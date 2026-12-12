import { rejectBattleCommand } from "./battle";
import type { BattleState } from "./battle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import {
  drawTrinket,
  drawTrinketAtLevel,
  chooseTrinket,
  trinketOptions,
} from "../trinkets/trinket-acquisition";
import { finishTurn } from "../dungeon/encounter";
import { triggerBattlePassive } from "./battle-passive";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { endAfterCasualties, removeCasualties } from "../dungeon/encounter";
import { resolveEldritchVaultChoice } from "../../core/rooms/darkest-03-eldritch-vault-battle";
import { familyTrinketsLair } from "../../warrens/quests/p003-family-trinkets";
import { familyTrinketsQuest } from "../../../../data/src/warrens/quests/p003-family-trinkets";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import trinketFile from "../../../../data/normalized/corebox/trinket.json";
import type { LootToken } from "../trinkets/loot";

const heroes = (battle: BattleState) =>
  battle.entities
    .filter((entity) => entity.side === "hero")
    .map((hero) => ({
      id: hero.id,
      dead: hero.dead,
      ...(hero.heroLevel === undefined ? {} : { level: hero.heroLevel }),
    }));

export function openBattleTrinketChoice(
  state: GameState,
  actorId: string,
  prompt: string,
  events: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle!,
    pool = battle.trinkets!;
  const options = trinketOptions(pool, heroes(battle)).map(({ id, label }) => ({ id, label }));
  if (!options.length) return rejectBattleCommand(state, "饰品获得缺少完整牌池或合法接收选项");
  const card = pool.cards.find((card) => card.id === pool.incoming!.cardId)!;
  const choice = {
    id: `battle-trinket:${battle.choiceCursor}`,
    actorId,
    prompt: `${prompt} · ${card.name}；${card.verification.unverified ? "卡面未复核，可明确弃新卡或保留停点等待复核" : "选择携带者、转交或弃牌"}`,
    options,
  };
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        choiceCursor: battle.choiceCursor + 1,
        pending: { type: "trinketReward", actorId, choice },
      },
    },
    events,
    pendingChoice: choice,
  };
}

function pendingTrinket(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  prompt = "Loot the Chest",
): ApplyResult {
  return openBattleTrinketChoice(state, actorId, prompt, events);
}

/** Stygian 宝箱与秘库先支付两行动及压力。调用方只给存活使用者开启抽牌。 */
export function payRoomTrinketCost(
  state: GameState,
  actorId: string,
  amount: number,
  room: string,
): ApplyResult {
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "房间饰品需要当前英雄回合");
  const passive = triggerBattlePassive(b, state.seed, [actorId], { type: "stress", amount });
  if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
  const pressure = resolveBattlePressure({
    state: {
      ...state,
      battle: {
        ...passive.battle,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    events: [
      ...passive.events,
      {
        type: "roomInteractionResolved",
        actorId,
        message: `${room}：支付2行动和压力 +${amount}`,
      },
    ],
  });
  const refused = pressure.events.find((event) => event.type === "commandRefused");
  if (refused) return rejectBattleCommand(state, refused.message);
  return removeCasualties(pressure, pressureCasualties(b, pressure));
}

/** T5的两个行动在成功抽牌时只扣一次，每场只允许一次。 */
export function lootTreasureChest(state: GameState, actorId: string): ApplyResult {
  const original = state.battle,
    turn = original?.encounter?.turn,
    actor = original?.entities.find((entity) => entity.id === actorId),
    area = original?.areas.find((a) => a.id === actor?.areaId);
  if (
    !original ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 2 ||
    turn.mustMove ||
    !actor ||
    actor.dead ||
    actor.side !== "hero" ||
    !area?.lootTheChest ||
    original.lootChestUsed ||
    original.pending ||
    original.shuffleIntents.length ||
    original.shuffleContinuation
  )
    return rejectBattleCommand(state, "Loot the Chest需要当前英雄在T5、两个可用行动且本场尚未使用");
  if (
    !original.trinkets ||
    (state.dungeon && original.trinkets.level !== state.dungeon.explorationSetup?.dungeonLevel)
  )
    return rejectBattleCommand(state, "缺少本地牢等级的完整饰品牌池");
  const cost = area.lootTheChestStress;
  const paid = cost
    ? payRoomTrinketCost(state, actorId, cost, "Loot the Chest")
    : { state, events: [] };
  if (paid.events.some((event) => event.type === "commandRefused")) return paid;
  const b = paid.state.battle!;
  if (b.entities.find((e) => e.id === actorId)!.dead) {
    const spent = {
      ...paid,
      state: { ...paid.state, battle: { ...b, lootChestUsed: true as const } },
    };
    return endAfterCasualties(spent) ?? finishTurn(spent.state, actorId, spent.events);
  }
  const drawn = drawTrinket(b.trinkets!, heroes(b), actorId, state.seed, b.rngCursor);
  if (drawn.status === "refused") return rejectBattleCommand(state, drawn.reason);
  return pendingTrinket(
    {
      ...paid.state,
      battle: {
        ...b,
        trinkets: drawn.pool,
        rngCursor: drawn.cursor,
        lootChestUsed: true,
        encounter: cost
          ? b.encounter!
          : { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    actorId,
    [
      ...paid.events,
      {
        type: "roomInteractionResolved",
        actorId,
        message: cost
          ? "Loot the Chest：从完整饰品牌堆抽1张，本场已使用"
          : "Loot the Chest：花2行动，从完整饰品牌堆抽1张；本场已使用",
      },
    ],
  );
}

/** 入口由 interactLoot 核对当前英雄、行动与同区宝箱。 */
export function openFamilyTrinketsChest(
  state: GameState,
  actorId: string,
  token: LootToken,
): ApplyResult {
  const d = state.dungeon!;
  const battle = state.battle!;
  const turn = battle.encounter!.turn;
  if (turn.type !== "hero" || !battle.trinkets || !battle.loot)
    return rejectBattleCommand(state, "Family Trinkets：缺少当前拾取行动或饰品牌池");
  const drawn = drawTrinketAtLevel(
    battle.trinkets,
    heroes(battle),
    actorId,
    familyTrinketsQuest.trinketLevel,
    state.seed,
    battle.rngCursor,
    normalizedTrinketFileSchema.parse(trinketFile).cards,
  );
  if (drawn.status === "refused") return rejectBattleCommand(state, drawn.reason);
  const result = openBattleTrinketChoice(
    {
      ...state,
      dungeon: {
        ...d,
        familyTrinketsByLair: {
          ...d.familyTrinketsByLair,
          [d.position]: drawn.pool.incoming!.cardId,
        },
      },
      battle: {
        ...battle,
        trinkets: drawn.pool,
        rngCursor: drawn.cursor,
        loot: {
          ...battle.loot,
          placed: battle.loot.placed.filter((entry) => entry.id !== token.id),
          claimedIds: [...battle.loot.claimedIds, token.id],
        },
        encounter: { ...battle.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    actorId,
    "Family Trinkets：巢穴首个宝箱",
    [{ type: "roomInteractionResolved", actorId, message: "拾取巢穴首个宝箱，抽取一件 II 级饰品" }],
  );
  const refusal = result.events.find((event) => event.type === "commandRefused");
  return refusal ? rejectBattleCommand(state, refusal.message) : result;
}

export function resolveBattleTrinketChoice(state: GameState, optionId: string): ApplyResult {
  const b = state.battle!;
  if (b.eldritchVaultOffer) return resolveEldritchVaultChoice(state, optionId);
  const pending = b.pending,
    turn = b.encounter?.turn;
  const d = state.dungeon;
  const familyChest =
    d &&
    familyTrinketsLair(d) &&
    d.familyTrinketsByLair?.[d.position] === b.trinkets?.incoming?.cardId;
  if (
    pending?.type !== "trinketReward" ||
    turn?.type !== "hero" ||
    turn.actorId !== pending.actorId ||
    !b.trinkets ||
    (!b.lootChestUsed && !familyChest && !b.warrensShiniesReward) ||
    b.trinkets.incoming?.actorId !== pending.actorId
  )
    return rejectBattleCommand(state, "饰品获得上下文无效");
  const chosen = chooseTrinket(b.trinkets, heroes(b), optionId);
  if (chosen.status === "refused") return rejectBattleCommand(state, chosen.reason);
  const { warrensShiniesReward, ...finished } = b;
  const next: GameState = {
    ...state,
    battle: {
      ...(chosen.pool.incoming && warrensShiniesReward ? b : finished),
      trinkets: chosen.pool,
      pending: null,
    },
  };
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId: pending.actorId,
      message: chosen.pool.incoming
        ? "饰品转交／腾位完成，继续处理原入牌；不重抽、不重复扣行动"
        : "饰品获得选择完成；新装备正置，不自动使用能力或翻面",
    },
  ];
  if (chosen.pool.incoming) return pendingTrinket(next, pending.actorId, events);
  return turn.actions === 0 ? finishTurn(next, pending.actorId, events) : { state: next, events };
}
