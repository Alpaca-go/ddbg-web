import { MILITIA_TRAINING } from "../../../../../data/src/core/hamlet/hamlet-event-rules";
import rawEvents from "../../../../../data/normalized/corebox/hamlet_event.json";
import { hamletEventFileSchema } from "../../../../../data/src/core/hamlet/hamlet-event";
import type { HamletEventCard } from "../../../../../data/src/core/hamlet/hamlet-event";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { conditionPoolProblem } from "../../../shared/core/conditions";
import { createRng } from "../../../shared/core/rng";
import { runBossHook } from "../../../core/bosses/hooks";
import { readActiveBossThreatScript } from "../../../core/bosses/threat-script";
import { applyBossThreatBlackSheepBeforeHamletEvent } from "../../../core/bosses/threat-passive-runtime";
import { shamblerHamletEventDrawCountFromBossThreat } from "../../../core/bosses/threat-passive";
import type { BossScriptDefinition } from "../../../core/bosses/types";
import type { HamletEventState } from "../../../shared/hamlet/hamlet-event";
import { requiresRuinsActAdvance } from "../../../shared/hamlet/act-transition-readiness";
import { beginCaregiversConvention } from "../../../shared/hamlet/hamlet-caregivers";
import { applyTownFair } from "../../../shared/hamlet/hamlet-town-fair";
import { beginLaborForce } from "../../../shared/hamlet/hamlet-labor-force";
import { applyUnsettlingDarkness } from "../../../shared/hamlet/hamlet-unsettling-darkness";
import { applyTravelingMerchants } from "../../../shared/hamlet/hamlet-traveling-merchants";
import {
  beginGuildTraining,
  beginMilitiaTraining,
} from "../../../shared/hamlet/hamlet-guild-training";
import { applyInGoodSpirits } from "../../../shared/hamlet/hamlet-in-good-spirits";
import { applySupplyRun } from "../../../shared/hamlet/hamlet-supply-run";
import { beginFeast } from "../../../shared/hamlet/hamlet-feast";
import { applyLostShipment } from "../../../shared/hamlet/hamlet-lost-shipment";

const catalog = hamletEventFileSchema.parse(rawEvents).cards;

const deferredRuntimes = [
  "lostShipment",
  "feast",
  "supplyRun",
  "removeQuirks",
  "townFair",
  "laborForce",
  "unsettlingDarkness",
  "travelingMerchants",
  "guildTraining",
  "militiaTraining",
  "inGoodSpirits",
] as const;

function shuffleIds(ids: readonly string[], seed: number, cursor: number) {
  const rng = createRng(seed);
  const deck = [...ids];
  for (let i = 0; i < cursor; i++) rng.next();
  let nextCursor = cursor;
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    nextCursor++;
  }
  return { deck, cursor: nextCursor };
}

function readHamletPassive(script: BossScriptDefinition) {
  return runBossHook(script, "threatPassiveHamlet", { scriptId: script.id, side: "hamlet" });
}

export function shamblerDreamlightSkipsEventEffect(
  script: BossScriptDefinition,
  card: HamletEventCard,
): boolean {
  const passive = readHamletPassive(script);
  if (passive.status !== "ok" || passive.effect !== "shamblerDreamlightHamlet") return false;
  return card.days === 1 || card.days === 2;
}

export function shamblerDarkSunPreparationDays(
  script: BossScriptDefinition,
  preparationDays: number,
): number {
  const passive = readHamletPassive(script);
  if (passive.status !== "ok" || passive.effect !== "shamblerDarkSunHamlet") return preparationDays;
  return Math.max(passive.minimumPreparationDays, preparationDays + passive.preparationDaysDelta);
}

function applyDeferredHamletEvent(
  state: GameState,
  card: HamletEventCard,
  hamlet: HamletEventState,
): ApplyResult {
  const apply =
    card.runtime === "lostShipment"
      ? applyLostShipment
      : card.runtime === "feast"
        ? beginFeast
        : card.runtime === "supplyRun"
          ? applySupplyRun
          : card.runtime === "removeQuirks"
            ? beginCaregiversConvention
            : card.runtime === "laborForce"
              ? beginLaborForce
              : card.runtime === "unsettlingDarkness"
                ? applyUnsettlingDarkness
                : card.runtime === "travelingMerchants"
                  ? applyTravelingMerchants
                  : card.runtime === "guildTraining"
                    ? beginGuildTraining
                    : card.runtime === "militiaTraining"
                      ? beginMilitiaTraining
                      : card.runtime === "inGoodSpirits"
                        ? applyInGoodSpirits
                        : applyTownFair;
  return apply({ ...state, dungeon: { ...state.dungeon!, hamlet } });
}

function finalizeHamletDraw(
  state: GameState,
  script: BossScriptDefinition,
  effectCard: HamletEventCard,
  otherId: string,
  preparationDays: number,
  remainingDeck: readonly string[],
  cursor: number,
  prepEvents: GameEvent[] = [],
): ApplyResult {
  const d = state.dungeon!;
  const adjustedDays = shamblerDarkSunPreparationDays(script, preparationDays);
  const skipEffect = shamblerDreamlightSkipsEventEffect(script, effectCard);
  if (
    !skipEffect &&
    (effectCard.runtime === "removeDisease" || effectCard.runtime === "removeQuirks")
  ) {
    const problem = d.conditions ? conditionPoolProblem(d.conditions, d.heroes) : "缺疾病牌池";
    if (problem || d.heroes.some((hero) => hero.dead)) {
      return rejectBattleCommand(state, problem ?? "请先完成死亡英雄补位");
    }
  }
  const candidates =
    !skipEffect && effectCard.runtime === "removeDisease"
      ? d.heroes.filter((hero) => hero.diseaseId)
      : [];
  const pending = candidates.length
    ? {
        id: `hamlet-medical:${d.decision}`,
        actorId: "party",
        prompt: "Medical Breakthrough：队伍选择一名英雄，移除其疾病（卡面 p11）",
        options: candidates.map((hero) => ({
          id: hero.id,
          label: `${hero.id}：移除 ${d.conditions!.diseases.find((disease) => disease.id === hero.diseaseId)!.name}`,
        })),
      }
    : null;
  const implemented =
    effectCard.runtime !== "unimplemented" &&
    effectCard.dayBadge.status === "confirmed" &&
    effectCard.days !== null;
  const ready =
    implemented &&
    !skipEffect &&
    !pending &&
    !deferredRuntimes.includes(effectCard.runtime as never);
  const returned =
    ready || skipEffect
      ? shuffleIds([...remainingDeck, otherId, effectCard.id], state.seed, cursor)
      : shuffleIds([...remainingDeck, otherId], state.seed, cursor);
  const hamlet: HamletEventState = {
    deck: returned.deck,
    permanentlyRemoved: d.hamletMemory?.permanentlyRemoved ?? [],
    active: ready || skipEffect ? null : effectCard.id,
    last: effectCard.id,
    phase: ready || skipEffect ? "awaitingCaretaker" : "eventBlocked",
    preparationDays: adjustedDays,
    day: 1,
    noCaretaker: effectCard.runtime === "noCaretaker",
    extraBlock: effectCard.runtime === "extraBlock",
    caretaker: null,
    blockedBuildings: [],
    heroOrder: [],
  };
  const { shamblerUnfortunateTie: _tie, hamletMemory: _memory, ...dungeonBase } = d;
  void _tie;
  void _memory;
  if (skipEffect) {
    return {
      state: {
        ...state,
        dungeon: {
          ...dungeonBase,
          cursor: returned.cursor,
          hamlet: { ...hamlet, phase: "awaitingCaretaker", active: null },
        },
      },
      events: [
        ...prepEvents,
        {
          type: "dungeonUpdated",
          message: `Shambler · Dreamlight：忽略 ${effectCard.id} 的效果（1–2 准备日事件）`,
        },
      ],
    };
  }
  if (deferredRuntimes.includes(effectCard.runtime as never)) {
    const result = applyDeferredHamletEvent(
      { ...state, dungeon: { ...dungeonBase, cursor: returned.cursor } },
      effectCard,
      hamlet,
    );
    const refused = result.events.find((event) => event.type === "commandRefused");
    return refused
      ? rejectBattleCommand(state, refused.message)
      : { ...result, events: [...prepEvents, ...result.events] };
  }
  return {
    state: {
      ...state,
      dungeon: {
        ...dungeonBase,
        cursor: returned.cursor,
        hamlet,
        ...(pending ? { pending, decision: d.decision + 1 } : {}),
      },
    },
    events: [
      ...prepEvents,
      {
        type: "dungeonUpdated",
        message: pending
          ? `${effectCard.name}：等待队伍选择移除疾病的英雄，尚未开始准备日`
          : `村庄事件：${effectCard.name}（准备 ${adjustedDays} 天）`,
      },
    ],
    ...(pending ? { pendingChoice: pending } : {}),
  };
}

// 问号只在比较阶段按放弃训练的天数计算。若选中训练效果，再由全队决定是否跳过准备。
function comparisonDays(card: HamletEventCard) {
  return card.id === MILITIA_TRAINING.id && card.runtime === "militiaTraining"
    ? MILITIA_TRAINING.declinedDays
    : card.days;
}

export function tryShamblerUnfortunateEventsDraw(
  state: GameState,
  legacyCardReview: boolean,
): ApplyResult | null {
  const d = state.dungeon;
  if (d?.darkest || (d && requiresRuinsActAdvance(d))) return null;
  const script = d ? readActiveBossThreatScript(d) : undefined;
  if (!script || shamblerHamletEventDrawCountFromBossThreat(script) < 2) return null;
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    !d.questSummary?.awarded ||
    d.pending ||
    d.hamlet ||
    !Number.isSafeInteger(d.cursor + 40)
  )
    return null;

  const blackSheep = applyBossThreatBlackSheepBeforeHamletEvent(state, legacyCardReview);
  if (blackSheep.events.some((event) => event.type === "commandRefused")) return blackSheep;
  state = blackSheep.state;
  if (blackSheep.pendingChoice || state.dungeon?.pending || state.dungeon?.phase !== "inHamlet") {
    return { ...blackSheep, events: blackSheep.events };
  }

  const memory = state.dungeon!.hamletMemory;
  const source = memory
    ? memory.deck.filter((id) => !memory.permanentlyRemoved.includes(id))
    : catalog.map((c) => c.id);
  if (source.length < 2) {
    return rejectBattleCommand(state, "Unfortunate Events：村庄事件牌堆不足 2 张");
  }
  const drawn = memory
    ? { deck: [...source], cursor: state.dungeon!.cursor }
    : shuffleIds(source, state.seed, state.dungeon!.cursor);
  const idA = drawn.deck.shift()!;
  const idB = drawn.deck.shift()!;
  const cardA = catalog.find((c) => c.id === idA)!;
  const cardB = catalog.find((c) => c.id === idB)!;
  const daysA = comparisonDays(cardA);
  const daysB = comparisonDays(cardB);
  if (!daysA || !daysB) {
    return rejectBattleCommand(state, "Unfortunate Events：抽到的卡缺少已确认准备日");
  }

  const prepEvents: GameEvent[] = [
    ...blackSheep.events,
    {
      type: "dungeonUpdated",
      message: `Shambler · Unfortunate Events：抽 ${cardA.id}（${daysA}d）与 ${cardB.id}（${daysB}d）`,
    },
  ];
  if (daysA === daysB) {
    const pendingId = `shambler-unfortunate:${state.dungeon!.decision}`;
    const pending = {
      id: pendingId,
      actorId: "party",
      prompt: [idA, idB].includes(MILITIA_TRAINING.id)
        ? `Unfortunate Events：民兵训练按 ${daysA} 天比较。选择一张事件生效，若接受全员训练则跳过准备。`
        : "Unfortunate Events：准备日相同，选择要生效的事件（准备日不变）",
      options: [
        { id: cardA.id, label: `${cardA.name}` },
        { id: cardB.id, label: `${cardB.name}` },
      ],
    };
    return {
      state: {
        ...state,
        dungeon: {
          ...state.dungeon!,
          cursor: drawn.cursor,
          decision: state.dungeon!.decision + 1,
          pending,
          shamblerUnfortunateTie: {
            cardIds: [idA, idB],
            preparationDays: daysA,
            deck: drawn.deck,
            cursor: drawn.cursor,
          },
        },
      },
      events: prepEvents,
      pendingChoice: pending,
    };
  }

  const prepDays = Math.min(daysA, daysB);
  const effectCard = daysA < daysB ? cardB : cardA;
  const otherId = effectCard.id === idA ? idB : idA;
  return finalizeHamletDraw(
    state,
    script,
    effectCard,
    otherId,
    prepDays,
    drawn.deck,
    drawn.cursor,
    prepEvents,
  );
}

export function chooseShamblerUnfortunateEvent(state: GameState, optionId: string): ApplyResult {
  const tie = state.dungeon?.shamblerUnfortunateTie;
  const script = state.dungeon ? readActiveBossThreatScript(state.dungeon) : undefined;
  if (!tie || !script || !tie.cardIds.includes(optionId)) {
    return rejectBattleCommand(state, "Unfortunate Events：选择无效");
  }
  const card = catalog.find((entry) => entry.id === optionId);
  if (!card) return rejectBattleCommand(state, "Unfortunate Events：事件卡缺失");
  const otherId = tie.cardIds.find((id) => id !== optionId) ?? tie.cardIds[0]!;
  return finalizeHamletDraw(
    { ...state, dungeon: { ...state.dungeon!, pending: null } },
    script,
    card,
    otherId,
    tie.preparationDays,
    tie.deck,
    tie.cursor,
    [{ type: "dungeonUpdated", message: `Unfortunate Events：选择效果 ${card.id}` }],
  );
}
