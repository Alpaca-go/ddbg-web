import type { ApplyResult, GameState } from "../../shared/core/command";
import { statusProjection } from "../../shared/core/status";
import { warrensMechanicsActive } from "../mechanics";
import { readCompletedWarrensOrdinaryRule } from "./room-active-effect";
import { readWarrensStygianRule } from "./stygian-room-effects";

/** 同一批多目标伤口按已结算目标顺序锁定。死亡也消耗本轮唯一触发。 */
export function trackExperimentDepositWounds(before: GameState, result: ApplyResult): ApplyResult {
  const b = result.state.battle;
  const round = b?.encounter?.round;
  if (
    !b ||
    !round ||
    round !== before.battle?.encounter?.round ||
    b.warrensExperimentTarget?.round === round ||
    !warrensMechanicsActive(result.state) ||
    !experimentDepositRule(result.state) ||
    result.events.some((e) => e.type === "commandRefused")
  )
    return result;
  const wounded = b.entities.filter((entity) => {
    if (entity.side !== "monster") return false;
    const prior = before.battle?.entities.find(({ id }) => id === entity.id);
    return prior && !prior.dead && entity.wounds > prior.wounds;
  });
  if (!wounded.length) return result;
  const resolvedIds = result.events.flatMap((event) => {
    if (event.type === "heroSkillTargetsResolved" || event.type === "monsterSkillTargetsResolved")
      return event.resolutions.map(({ targetId }) => targetId);
    if (event.type === "heroSkillResolved" || event.type === "monsterSkillResolved")
      return [event.resolution.targetId, event.actorId];
    return [];
  });
  const actorId = resolvedIds.find((id) => wounded.some((e) => e.id === id)) ?? wounded[0]!.id;
  return {
    ...result,
    state: { ...result.state, battle: { ...b, warrensExperimentTarget: { round, actorId } } },
  };
}

function experimentDepositRule(state: GameState) {
  return (
    readWarrensStygianRule(state.dungeon, "experimentDeposit") ??
    readCompletedWarrensOrdinaryRule(state.dungeon, "experimentDeposit")
  );
}

export function experimentDepositGoal(state: GameState, actorId: string): string | undefined {
  const battle = state.battle;
  const target = battle?.warrensExperimentTarget;
  if (!target || target.round !== battle?.encounter?.round || target.actorId !== actorId) return;
  return experimentDepositRule(state)?.areaId;
}

export function recoverExperimentDepositMonster(result: ApplyResult, actorId: string): ApplyResult {
  const { state } = result;
  const rule = experimentDepositRule(state);
  const goal = experimentDepositGoal(state, actorId);
  const b = state.battle;
  const actor = b?.entities.find(({ id }) => id === actorId);
  if (!rule || !goal || !b || !actor || actor.dead || actor.areaId !== goal) return result;
  const buff = "buffDuration" in rule ? rule.buffDuration : undefined;
  const stacks = buff
    ? [...(actor.statusStacks ?? []), { kind: "buff" as const, remaining: buff }]
    : undefined;
  const healed = {
    ...actor,
    wounds: 0,
    ...(stacks
      ? { statusStacks: stacks, ...statusProjection(stacks, actor.innateProtection) }
      : {}),
  };
  return {
    state: {
      ...state,
      battle: { ...b, entities: b.entities.map((e) => (e.id === actorId ? healed : e)) },
    },
    events: [
      ...result.events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensExperimentDeposit",
        message: buff
          ? `Experiment Deposit：完全治疗并获得增益 ${buff}t`
          : "Experiment Deposit：完全治疗",
      },
    ],
  };
}
