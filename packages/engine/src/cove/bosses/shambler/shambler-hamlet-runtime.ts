import rawEvents from "../../../../../data/normalized/corebox/hamlet_event.json";
import { hamletEventFileSchema } from "../../../../../data/src/core/hamlet/hamlet-event";
import type { HamletEventCard } from "../../../../../data/src/core/hamlet/hamlet-event";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { createRng } from "../../../shared/core/rng";
import { runBossHook } from "../../../core/bosses/hooks";
import {
  applyBossThreatBlackSheepBeforeHamletEvent,
  readActiveBossThreatScript,
} from "../../../core/bosses/threat-passive-runtime";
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
  preparationDays: number,
  deck: readonly string[],
  cursor: number,
  prepEvents: GameEvent[] = [],
): ApplyResult {
  const adjustedDays = shamblerDarkSunPreparationDays(script, preparationDays);
  const skipEffect = shamblerDreamlightSkipsEventEffect(script, effectCard);
  const implemented =
    effectCard.runtime !== "unimplemented" &&
    effectCard.dayBadge.status === "confirmed" &&
    effectCard.days !== null;
  const ready =
    implemented && !skipEffect && !deferredRuntimes.includes(effectCard.runtime as never);
  const hamlet: HamletEventState = {
    deck: [...deck],
    permanentlyRemoved: state.dungeon!.hamletMemory?.permanentlyRemoved ?? [],
    active: ready ? null : effectCard.id,
    last: effectCard.id,
    phase: ready ? "awaitingCaretaker" : "eventBlocked",
    preparationDays: adjustedDays,
    day: 1,
    noCaretaker: effectCard.runtime === "noCaretaker",
    extraBlock: effectCard.runtime === "extraBlock",
    caretaker: null,
    blockedBuildings: [],
    heroOrder: [],
  };
  if (skipEffect) {
    return {
      state: {
        ...state,
        dungeon: (() => {
          const { shamblerUnfortunateTie: _tie, ...dungeonBase } = state.dungeon!;
          void _tie;
          return {
            ...dungeonBase,
            cursor,
            hamlet: { ...hamlet, phase: "awaitingCaretaker", active: null },
          };
        })(),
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
    const { shamblerUnfortunateTie: _tie, ...dungeonBase } = state.dungeon!;
    void _tie;
    const result = applyDeferredHamletEvent(
      { ...state, dungeon: { ...dungeonBase, cursor } },
      effectCard,
      hamlet,
    );
    return { ...result, events: [...prepEvents, ...result.events] };
  }
  return {
    state: {
      ...state,
      dungeon: (() => {
        const { shamblerUnfortunateTie: _tie, ...dungeonBase } = state.dungeon!;
        void _tie;
        return { ...dungeonBase, cursor, hamlet };
      })(),
    },
    events: [
      ...prepEvents,
      {
        type: "dungeonUpdated",
        message: `村庄事件：${effectCard.name}（准备 ${adjustedDays} 天）`,
      },
    ],
  };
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
  if (!cardA.days || !cardB.days) {
    return rejectBattleCommand(state, "Unfortunate Events：抽到的卡缺少已确认准备日");
  }

  const prepEvents: GameEvent[] = [
    ...blackSheep.events,
    {
      type: "dungeonUpdated",
      message: `Shambler · Unfortunate Events：抽 ${cardA.id}（${cardA.days}d）与 ${cardB.id}（${cardB.days}d）`,
    },
  ];
  const returned = shuffleIds([...drawn.deck, idA, idB], state.seed, drawn.cursor);

  if (cardA.days === cardB.days) {
    const pendingId = `shambler-unfortunate:${state.dungeon!.decision}`;
    const pending = {
      id: pendingId,
      actorId: "party",
      prompt: "Unfortunate Events：准备日相同，选择要生效的事件（准备日不变）",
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
          cursor: returned.cursor,
          pending,
          shamblerUnfortunateTie: {
            cardIds: [idA, idB],
            preparationDays: cardA.days,
            deck: returned.deck,
            cursor: returned.cursor,
          },
        },
      },
      events: prepEvents,
      pendingChoice: pending,
    };
  }

  const prepDays = Math.min(cardA.days, cardB.days);
  const effectCard = cardA.days < cardB.days ? cardB : cardA;
  return finalizeHamletDraw(
    state,
    script,
    effectCard,
    prepDays,
    returned.deck,
    returned.cursor,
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
  return finalizeHamletDraw(
    { ...state, dungeon: { ...state.dungeon!, pending: null } },
    script,
    card,
    tie.preparationDays,
    tie.deck,
    tie.cursor,
    [{ type: "dungeonUpdated", message: `Unfortunate Events：选择效果 ${card.id}` }],
  );
}
