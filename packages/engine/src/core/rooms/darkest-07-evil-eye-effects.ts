import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { gainDisease, gainNegativeQuirk, gainPositiveQuirk } from "../../shared/core/conditions";
import { readHeroPassiveDefence } from "../../shared/battle/battle-skill-status";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";

/** 仅处理尚未摧毁时的两类回合结束效果。 */
export function endTurnEvilEye(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const b = state.battle!;
  const actor = b.entities.find((e) => e.id === actorId)!;
  if (actor.dead || actor.side !== "hero") return null;
  const area = b.areas.find((a) => a.id === actor.areaId);
  if (area?.staringEyes) {
    const amount = area.staringEyesStress ?? 2;
    const paid = triggerBattlePassive(b, state.seed, [actorId], { type: "stress", amount });
    if (paid.status === "refused") return rejectBattleCommand(state, paid.reason);
    const pressure = resolveBattlePressure({
      state: { ...state, battle: paid.battle },
      events: [
        ...events,
        ...paid.events,
        {
          type: "areaStressResolved",
          actorId,
          message: `Staring Eyes：英雄结束回合压力 +${amount}`,
        },
      ],
    });
    if (pressure.events.some((e) => e.type === "commandRefused")) return pressure;
    const result = removeCasualties(pressure, newlyDefeatedIds(b, pressure.state.battle!.entities));
    return endAfterCasualties(result) ?? result;
  }
  if (!area?.evilGaze || b.evilEyeDestroyed) return null;
  return gainEyeQuirk(state, actorId, events, false, gainEyeDisease);
}

export function gainEyeQuirk(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  destroyed: boolean,
  onResolved: (result: ApplyResult, actorId: string) => ApplyResult,
): ApplyResult {
  const b = state.battle!;
  if (!b.conditions) return rejectBattleCommand(state, "Evil Gaze需要完整怪癖池");
  const gained = (destroyed ? gainPositiveQuirk : gainNegativeQuirk)(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    actorId,
    state.seed,
    b.rngCursor,
  );
  if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
  const next = {
    ...state,
    battle: {
      ...b,
      conditions: gained.pool,
      rngCursor: gained.cursor,
      entities: b.entities.map((e) => gained.heroes.find((h) => h.id === e.id) ?? e),
    },
  };
  const recorded: readonly GameEvent[] = [
    ...events,
    {
      type: "passiveTriggered",
      entityId: actorId,
      trigger: "evilGaze",
      message: `Evil Eye：获得${destroyed ? "正面" : "负面"}怪癖 ${gained.quirkId}`,
    },
  ];
  if (gained.replaceOptions)
    return openEyeQuirkChoice(
      { state: next, events: recorded },
      actorId,
      gained.replaceOptions,
      destroyed,
    );
  const result = removeCasualties(
    { state: next, events: recorded },
    newlyDefeatedIds(b, next.battle.entities),
  );
  return endAfterCasualties(result) ?? onResolved(result, actorId);
}

function openEyeQuirkChoice(
  result: ApplyResult,
  actorId: string,
  options: readonly string[],
  destroyed: boolean,
  afterDisease?: true,
): ApplyResult {
  const b = result.state.battle!;
  const choice = {
    id: `evil-eye:${b.choiceCursor}`,
    prompt: "第四张怪癖：替换正面怪癖或弃掉新正面卡",
    options: options.map((id) => ({
      id,
      label: b.conditions!.quirks.find((q) => q.id === id)!.name,
    })),
  };
  return {
    state: {
      ...result.state,
      battle: {
        ...b,
        choiceCursor: b.choiceCursor + 1,
        pending: {
          type: "evilEyeQuirk",
          actorId,
          choice,
          events: result.events,
          destroyed,
          ...(afterDisease ? { afterDisease } : {}),
        },
      },
    },
    events: result.events,
    pendingChoice: choice,
  };
}

/** 先结清 Evil Gaze 的怪癖，随后仅对仍存活的英雄结算疾病。 */
export function gainEyeDisease(result: ApplyResult, actorId: string): ApplyResult {
  const { state, events } = result;
  const b = state.battle!;
  const actor = b.entities.find((e) => e.id === actorId)!;
  if (actor.dead || !b.areas.find((a) => a.id === actor.areaId)?.evilGazeDisease) return result;
  const defence = readHeroPassiveDefence(b, actor);
  if (!b.conditions || !defence)
    return rejectBattleCommand(state, "Evil Gaze 疾病需要完整牌堆与已核实的英雄免疫");
  if (defence.diseaseImmune)
    return {
      ...result,
      events: [
        ...events,
        {
          type: "passiveTriggered",
          entityId: actorId,
          trigger: "diseaseImmunity",
          message: "Evil Gaze：英雄免疫本次疾病",
        },
      ],
    };
  const gained = gainDisease(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    actorId,
    state.seed,
    b.rngCursor,
    b,
  );
  if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
  const entities = b.entities.map((e) => gained.heroes.find((h) => h.id === e.id) ?? e);
  const acquired: ApplyResult = {
    state: {
      ...state,
      battle: { ...b, entities, conditions: gained.pool, rngCursor: gained.cursor },
    },
    events: [
      ...events,
      {
        type: "diseaseAcquired",
        entityId: actorId,
        diseaseId: gained.diseaseId,
        ...(gained.quirkId ? { quirkId: gained.quirkId } : {}),
        message: "Evil Gaze：已在怪癖结算后抽取疾病",
      },
    ],
  };
  if (gained.replaceOptions)
    return openEyeQuirkChoice(acquired, actorId, gained.replaceOptions, false, true);
  const removed = removeCasualties(acquired, newlyDefeatedIds(b, entities));
  return endAfterCasualties(removed) ?? removed;
}
