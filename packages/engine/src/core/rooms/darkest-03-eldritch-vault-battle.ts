import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import trinketFile from "../../../../data/normalized/corebox/trinket.json";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import { createRng } from "../../shared/core/rng";
import {
  discardHeldTrinket,
  setTrinketDeck,
  trinketDeck,
  trinketPoolProblem,
  withTrinketLevelPartition,
} from "../../shared/trinkets/trinket-acquisition";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { payRoomTrinketCost } from "../../shared/battle/battle-trinket";
import { pressureCasualties, resolveBattlePressure } from "../../shared/core/pressure";
import { endAfterCasualties, finishTurn, removeCasualties } from "../../shared/dungeon/encounter";

const trinketCatalog = () => normalizedTrinketFileSchema.parse(trinketFile).cards;

const heroesInPlay = (state: GameState) => {
  const battle = state.battle!;
  return battle.entities
    .filter((e) => e.side === "hero")
    .map((e) => ({
      id: e.id,
      dead: e.dead,
      ...(e.heroLevel === undefined ? {} : { level: e.heroLevel }),
    }));
};

function shuffleWithCursor(
  ids: readonly string[],
  seed: number,
  cursor: number,
): { readonly deck: string[]; readonly cursor: number } {
  const deck = [...ids];
  const rng = createRng(seed);
  for (let i = 0; i < cursor; i += 1) rng.next();
  let nextCursor = cursor;
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    nextCursor += 1;
  }
  return { deck, cursor: nextCursor };
}

function canInteract(state: GameState, actorId: string) {
  const b = state.battle,
    t = b?.encounter?.turn;
  const actor = b?.entities.find((e) => e.id === actorId);
  return !!(
    state.dungeon?.phase === "inBattle" &&
    b &&
    t?.type === "hero" &&
    t.actorId === actorId &&
    t.actions >= 2 &&
    !t.mustMove &&
    actor?.side === "hero" &&
    !actor.dead &&
    b.areas.find((a) => a.id === actor.areaId)?.eldritchVaultTrinkets &&
    !b.pending &&
    !b.shuffleIntents.length &&
    !b.shuffleContinuation
  );
}

/**
 * R-156、R-289：英雄在绿星区花 2 行动，一次抽取存活英雄数量的 III 级饰品；
 * 可从中选择 1 张装备（或替换自身现有饰品）并承受 +2 压力，也可一张不选（0 压力）；
 * 所有未选择的饰品卡重新洗回 III 级饰品牌堆。
 * Stygian 替换卡（eldritchVaultPayBeforeDraw）另在抽牌前先承受在场英雄数压力。
 */
export function beginEldritchVault(state: GameState, actorId: string): ApplyResult {
  if (!canInteract(state, actorId))
    return rejectBattleCommand(
      state,
      "Eldritch Vault 需要当前英雄位于 E 区、有 2 行动且无待选或强制移动",
    );
  const original = state.battle!;
  if (
    !original.trinkets ||
    (state.dungeon && original.trinkets.level !== state.dungeon.explorationSetup?.dungeonLevel)
  )
    return rejectBattleCommand(state, "缺少本地牢等级的完整饰品牌池");
  const heroCount = original.entities.filter((e) => e.side === "hero" && !e.dead).length;
  if (!heroCount) return rejectBattleCommand(state, "没有在场英雄，无法按人数抽 III 级饰品");
  const actor = original.entities.find((e) => e.id === actorId)!;
  const prepaid = original.areas.some((a) => a.id === actor.areaId && a.eldritchVaultPayBeforeDraw);
  const paid = prepaid
    ? payRoomTrinketCost(state, actorId, heroCount, "Eldritch Vault")
    : { state, events: [] };
  if (paid.events.some((event) => event.type === "commandRefused")) return paid;
  const b = paid.state.battle!;
  const liveActor = b.entities.find((e) => e.id === actorId)!;
  if (liveActor.dead)
    return endAfterCasualties(paid) ?? finishTurn(paid.state, actorId, paid.events);

  const prepared = withTrinketLevelPartition(b.trinkets!, 3, trinketCatalog());
  const heroes = heroesInPlay(paid.state);
  const problem = trinketPoolProblem(prepared, heroes);
  if (problem || prepared.incoming)
    return rejectBattleCommand(state, problem ?? "饰品池已有未结算待选入牌");
  const partition = trinketDeck(prepared, 3);
  if (!partition) return rejectBattleCommand(state, "缺少 III 级完整饰品牌堆");
  const shuffled = partition.unshuffled
    ? shuffleWithCursor(partition.deck, state.seed, b.rngCursor)
    : { deck: [...partition.deck], cursor: b.rngCursor };
  if (!shuffled.deck.length)
    return rejectBattleCommand(state, "III 级饰品牌堆耗尽，未擅自洗回弃牌");
  if (prepaid && shuffled.deck.length < heroCount)
    return rejectBattleCommand(state, "III 级饰品牌堆不足以为在场英雄各抽一张");

  const drawCount = Math.min(heroCount, shuffled.deck.length);
  const drawnIds = shuffled.deck.slice(0, drawCount);
  const nextPool = setTrinketDeck(prepared, 3, shuffled.deck);

  const heldByActor = nextPool.held.filter((h) => h.heroId === actorId);
  const hasFreeSlot = liveActor.heroLevel !== undefined && heldByActor.length < liveActor.heroLevel;
  const options: { id: string; label: string }[] = [
    {
      id: "skip",
      label: "不选择任何饰品（0 压力，全部放回 III 级牌堆）",
    },
  ];
  const cardNames: string[] = [];
  for (const cardId of drawnIds) {
    const card = nextPool.cards.find((c) => c.id === cardId)!;
    cardNames.push(card.name);
    if (card.verification.unverified) continue;
    if (hasFreeSlot) {
      options.push({
        id: `equip:${cardId}`,
        label: `${actorId} 装备 ${card.name}（+2 压力）`,
      });
    } else {
      for (const held of heldByActor) {
        const heldCard = nextPool.cards.find((c) => c.id === held.cardId)!;
        if (!trinketDeck(nextPool, heldCard.level)) continue;
        options.push({
          id: `replace:${cardId}:${held.cardId}`,
          label: `${actorId} 装备 ${card.name} 并替换 ${heldCard.name}（+2 压力）`,
        });
      }
    }
  }

  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "Vault 需要当前英雄回合");
  const choice = {
    id: `battle-trinket:${b.choiceCursor}`,
    actorId,
    prompt: `Eldritch Vault：抽出 ${drawCount} 张 III 级饰品（${cardNames.join(" / ")}）；可择一装备或替换（+2 压力），不选则不加压力，未选饰品洗回牌堆`,
    options,
  };
  const events: GameEvent[] = [
    ...paid.events,
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Eldritch Vault：花 2 行动，抽出 ${drawCount} 张 III 级饰品（${cardNames.join(" / ")}）`,
    },
  ];
  return {
    state: {
      ...paid.state,
      battle: {
        ...b,
        trinkets: nextPool,
        rngCursor: shuffled.cursor,
        choiceCursor: b.choiceCursor + 1,
        eldritchVaultReward: true,
        eldritchVaultOffer: { cardIds: drawnIds },
        pending: { type: "trinketReward", actorId, choice },
        encounter: {
          ...b.encounter!,
          turn: { ...turn, actions: prepaid ? turn.actions : turn.actions - 2 },
        },
      },
    },
    events,
    pendingChoice: choice,
  };
}

/** R-289：结算 Eldritch Vault 多张 III 级饰品的单选装备／替换／放弃，并将未选卡洗回牌堆。 */
export function resolveEldritchVaultChoice(state: GameState, optionId: string): ApplyResult {
  const b = state.battle;
  const pending = b?.pending;
  const offer = b?.eldritchVaultOffer;
  const turn = b?.encounter?.turn;
  if (
    !b ||
    pending?.type !== "trinketReward" ||
    !offer ||
    !b.eldritchVaultReward ||
    !b.trinkets ||
    turn?.type !== "hero" ||
    turn.actorId !== pending.actorId
  )
    return rejectBattleCommand(state, "Eldritch Vault 饰品选择上下文无效");
  if (!pending.choice.options.some((opt) => opt.id === optionId))
    return rejectBattleCommand(state, "Eldritch Vault 饰品选择无效");

  const actorId = pending.actorId;
  const partition = trinketDeck(b.trinkets, 3);
  if (!partition) return rejectBattleCommand(state, "缺少 III 级饰品牌堆");

  if (optionId === "skip") {
    const reshuffled = shuffleWithCursor(partition.deck, state.seed, b.rngCursor);
    const nextPool = setTrinketDeck(b.trinkets, 3, reshuffled.deck);
    const cleared = clearEldritchVaultReward({
      ...state,
      battle: {
        ...b,
        trinkets: nextPool,
        rngCursor: reshuffled.cursor,
        pending: null,
      },
    });
    const events: GameEvent[] = [
      {
        type: "roomInteractionResolved",
        actorId,
        message: `Eldritch Vault：未选择饰品（0 压力），${offer.cardIds.length} 张饰品已重新洗回 III 级牌堆`,
      },
    ];
    return turn.actions === 0 ? finishTurn(cleared, actorId, events) : { state: cleared, events };
  }

  let cardId: string;
  let replaceCardId: string | null = null;
  if (optionId.startsWith("equip:")) {
    cardId = optionId.slice("equip:".length);
  } else if (optionId.startsWith("replace:")) {
    const rest = optionId.slice("replace:".length);
    const matched = offer.cardIds.find((id) => rest.startsWith(`${id}:`));
    if (!matched) return rejectBattleCommand(state, "Eldritch Vault 替换饰品选项无效");
    cardId = matched;
    replaceCardId = rest.slice(matched.length + 1);
  } else {
    return rejectBattleCommand(state, "Eldritch Vault 饰品选择无效");
  }

  if (!offer.cardIds.includes(cardId))
    return rejectBattleCommand(state, "选择的饰品不在本次 Eldritch Vault 抽牌中");
  const chosenCard = b.trinkets.cards.find((c) => c.id === cardId);
  if (!chosenCard || chosenCard.verification.unverified)
    return rejectBattleCommand(state, "所选饰品卡面未核实，不能装备");

  let workingPool = b.trinkets;
  if (replaceCardId !== null) {
    if (!workingPool.held.some((h) => h.heroId === actorId && h.cardId === replaceCardId))
      return rejectBattleCommand(state, "被替换饰品不属于当前英雄");
    const discarded = discardHeldTrinket(workingPool, replaceCardId);
    if (discarded.status === "refused") return rejectBattleCommand(state, discarded.reason);
    workingPool = discarded.pool;
  }

  const remainingDeckSource = trinketDeck(workingPool, 3)!.deck.filter((id) => id !== cardId);
  const reshuffled = shuffleWithCursor(remainingDeckSource, state.seed, b.rngCursor);
  const nextPool = {
    ...setTrinketDeck(workingPool, 3, reshuffled.deck),
    held: [...workingPool.held, { cardId, heroId: actorId, face: "upright" as const }],
  };
  const problem = trinketPoolProblem(nextPool, heroesInPlay(state));
  if (problem) return rejectBattleCommand(state, problem);

  const cleared = clearEldritchVaultReward({
    ...state,
    battle: {
      ...b,
      trinkets: nextPool,
      rngCursor: reshuffled.cursor,
      pending: null,
    },
  });
  const baseEvents: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Eldritch Vault：${actorId} 装备 ${chosenCard.name}（+2 压力），其余 ${offer.cardIds.length - 1} 张未选饰品已洗回 III 级牌堆`,
    },
  ];
  const passive = triggerBattlePassive(cleared.battle!, state.seed, [actorId], {
    type: "stress",
    amount: 2,
  });
  if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
  const pressure = resolveBattlePressure({
    state: {
      ...cleared,
      battle: { ...passive.battle, trinkets: passive.battle.trinkets ?? nextPool },
    },
    events: [...baseEvents, ...passive.events],
  });
  const refused = pressure.events.find((e) => e.type === "commandRefused");
  if (refused) return rejectBattleCommand(state, refused.message);
  const resolved = removeCasualties(pressure, pressureCasualties(b, pressure));
  const ended = endAfterCasualties(resolved);
  if (ended) return ended;
  const actorDead = resolved.state.battle!.entities.find((e) => e.id === actorId)?.dead ?? false;
  if (resolved.state.dungeon?.deathTrinketChoice) return resolved;
  return turn.actions === 0 || actorDead
    ? finishTurn(resolved.state, actorId, resolved.events)
    : resolved;
}

export function clearEldritchVaultReward(state: GameState): GameState {
  if (!state.battle) return state;
  const { eldritchVaultOffer, eldritchVaultReward, ...battle } = state.battle;
  if (eldritchVaultOffer === undefined && eldritchVaultReward === undefined) return state;
  return { ...state, battle };
}
