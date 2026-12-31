import { finishMonsterSelfAfterMove } from "./battle-monster-self";
import {
  applyPackMonsterSpeedModifiers,
  readPackMonsterMovementGoal,
  checkPackAreaEntryAllowed,
  checkPackMonsterMoveRefusal,
  isPackMonsterAlliedTargetAction,
  runPackAfterMonsterPositioned,
} from "../core/pack-hooks";
import { compareCodeUnits } from "../core/stable-json";
import { applyHeroAreaEntryEffects } from "./battle-hero-area-entry";
export { roomTileBattleAreas } from "./room-tile-areas";
import { isMonsterSupportSkill } from "./battle-monster-support";
import { isPyreCard } from "../../core/bosses/fanatic/pyre-skill";
import {
  isCollectedVestalCard,
  isBoneBearerRally,
} from "../../core/bosses/collector/collected-vestal";
import { distance, rejectBattleCommand, skillTargetView } from "./battle";
import type { BattleArea } from "./battle";
import type { ApplyResult, GameState } from "../core/command";
import { applyEncounterCommand } from "../dungeon/encounter";
import { readPrintedRange, readPrintedTargets } from "../../core/heroes/hero-skill";
import { readMonsterAttackView, resolveMonsterSkill } from "../core/monster-skill";
import { rejectDisplacement } from "./reject-battle-command";
import { isSmallMonster } from "./battle-small";
import { clearAncestorConditions } from "../../core/rooms/ruins-07-tomb-of-ancestor-battle";
import {
  preferEldritchPowerMoveOptions,
  scoreEldritchPowerApproachSteps,
} from "../../core/rooms/darkest-05-eldritch-power-chamber-battle";

export type MoveMonsterToRangeCommand = {
  readonly type: "moveMonsterToRange";
  readonly actorId: string;
};
export type MonsterPositionedEvent = {
  readonly type: "monsterPositioned";
  readonly actorId: string;
  readonly targetId: string;
  readonly from: string;
  readonly to: string;
  readonly steps: number;
  readonly skipped: boolean;
  readonly displaced?: { readonly entityId: string; readonly from: string; readonly to: string };
  readonly message: string;
};

/** 定位与预览共用几何、射程、速度和候选落点。此处不处理挤出、入场或出手。 */
function movementPlan(state: GameState, command: MoveMonsterToRangeCommand) {
  const battle = state.battle;
  const action = battle?.monsterAction;
  const turn = battle?.encounter?.turn;
  if (
    !battle ||
    !action ||
    action.actorId !== command.actorId ||
    turn?.type !== "monster" ||
    turn.actorId !== command.actorId
  )
    return rejectBattleCommand(state, "当前怪物回合必须先保存选招与目标");
  if (action.positioned) return rejectBattleCommand(state, "本回合已完成 Speed 定位");
  const actor = battle.entities.find((entity) => entity.id === action.actorId);
  const target = battle.entities.find((entity) => entity.id === action.targetId);
  const card = battle.monsters?.find((card) => card.id === actor?.monsterCardId);
  const selfAfterMove = action.selfAfterMove === true && action.actorId === action.targetId;
  const matchmanAction = isPackMonsterAlliedTargetAction(state, command.actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    (actor.stanceSlots !== 1 && actor.stanceSlots !== 2) ||
    !target ||
    (target.side !== "hero" &&
      !(
        (selfAfterMove ||
          isCollectedVestalCard(card?.id) ||
          isBoneBearerRally(card?.id, action.skillSlot) ||
          isMonsterSupportSkill(card?.id, action.skillSlot) ||
          matchmanAction) &&
        target.side === "monster"
      )) ||
    target.dead ||
    !card ||
    actor.life !== card.life
  )
    return rejectBattleCommand(state, "需要已关联卡牌、明确占格数的普通怪与存活英雄目标");
  const attack = readMonsterAttackView(card, action.skillSlot);
  if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
  const range = selfAfterMove
    ? { kind: "exact" as const, distance: 0 }
    : readPrintedRange(attack.view);
  // Matchman 的唯一目标是 Pounder，不给历史卡面投影补造英雄／怪物头图标。
  const targets =
    selfAfterMove || matchmanAction
      ? { kind: "exact" as const, max: 1 }
      : readPrintedTargets(attack.view);
  if ((range.kind !== "exact" && range.kind !== "interval") || targets.kind !== "exact")
    return rejectBattleCommand(state, "需要已核实射程与目标数量");
  const minRange = range.kind === "exact" ? range.distance : range.min;
  const maxRange = range.kind === "exact" ? range.distance : range.max;
  // 复用纯技能校验，不掷骰或写伤害；预设印刷距离只用来排除未知数值 / 不支持效果。
  const probe =
    selfAfterMove ||
    matchmanAction ||
    isCollectedVestalCard(card.id) ||
    isMonsterSupportSkill(card.id, action.skillSlot) ||
    isBoneBearerRally(card.id, action.skillSlot) ||
    isPyreCard(card.id)
      ? { status: "resolved" as const }
      : resolveMonsterSkill(
          card,
          action.skillSlot,
          {
            actor: {
              id: actor.id,
              wounds: actor.wounds,
              ...(actor.buffStacks === undefined ? {} : { buffStacks: actor.buffStacks }),
              ...(actor.shuffleResist === undefined ? {} : { shuffleResist: actor.shuffleResist }),
            },
            target: skillTargetView(target, battle),
            areaDistance: minRange,
            light: battle.light,
            shuffleChoice: "push",
            guardedHeroOmitted:
              !target.guard && battle.entities.some((e) => e.side === "hero" && !e.dead && e.guard),
          },
          1,
        );
  if (probe.status === "refused") return rejectBattleCommand(state, probe.reason);
  const heights = { low: 0, normal: 1, high: 2 };
  const targetArea = battle.areas.find((area) => area.id === target.areaId);
  const origin = battle.areas.find((area) => area.id === actor.areaId);
  if (!targetArea || !origin) return rejectBattleCommand(state, "角色区域不在已核实几何内");
  const inRange = (area: BattleArea) => {
    if (selfAfterMove) return true;
    const steps = distance(battle.areas, area.id, target.areaId);
    return (
      steps !== null &&
      steps >= minRange &&
      steps <= maxRange + (heights[area.elevation] > heights[targetArea.elevation] ? 1 : 0)
    );
  };
  const allowedIds = new Set(
    battle.areas
      .filter(
        (area) =>
          area.id === origin.id ||
          (checkPackAreaEntryAllowed(battle.entities, actor, area.id).allowed &&
            !checkPackMonsterMoveRefusal(state, actor.id, area.id)),
      )
      .map((area) => area.id),
  );
  const movementAreas = battle.areas
    .filter((area) => allowedIds.has(area.id))
    .map((area) => ({ ...area, adjacent: area.adjacent.filter((id) => allowedIds.has(id)) }));
  const goal = readPackMonsterMovementGoal(state, actor.id);
  const firing = movementAreas.filter(inRange);
  // 与全部几何出手位断开时原地跳过，不造距离或要求无用的 Speed。
  const unreachable =
    !goal &&
    !inRange(origin) &&
    !firing.some((area) => distance(movementAreas, origin.id, area.id) !== null);
  let options = [origin.id];
  let skipped = unreachable;
  if (goal ? goal !== origin.id : !inRange(origin) && !unreachable) {
    if (!Number.isSafeInteger(card.speed) || card.speed! < 0)
      return rejectBattleCommand(state, "缺少已核实 Speed 非负整数");
    const moveSpeed = applyPackMonsterSpeedModifiers(state, actor, card.speed!);
    const living = battle.entities.filter((entity) => !entity.dead && entity.id !== actor.id);
    if (
      living.some(
        (entity) =>
          entity.side === "monster" && entity.stanceSlots !== 1 && entity.stanceSlots !== 2,
      )
    )
      return rejectBattleCommand(state, "缺少占格数，不能猜容量占用");
    const reachable = movementAreas.filter((area) => {
      const steps = distance(movementAreas, origin.id, area.id);
      return steps !== null && steps <= moveSpeed;
    });
    if (reachable.some((area) => !Number.isSafeInteger(area.capacity) || area.capacity! < 0))
      return rejectBattleCommand(state, "移动候选区域缺少已核实容量");
    // 满员和敌方区域仍可穿过；最终落点按明确的 1 / 2 格计算。
    const occupied = (area: BattleArea) =>
      living
        .filter((entity) => entity.areaId === area.id)
        .reduce((sum, entity) => sum + (entity.side === "hero" ? 1 : entity.stanceSlots!), 0);
    // 先选择落点，再核对相邻去处；不能因去处满员而偷偷改选或跳过。
    const canEnd = (area: BattleArea) =>
      occupied(area) + actor.stanceSlots! <= area.capacity! ||
      (actor.stanceSlots === 2 && occupied(area) > 0) ||
      (!isSmallMonster(battle, actor) &&
        living.some((e) => e.areaId === area.id && isSmallMonster(battle, e)));
    const legal = reachable.filter(canEnd);
    if (goal) {
      const scored = legal.map(({ id }) => ({
        id,
        steps: distance(movementAreas, id, goal) ?? Infinity,
      }));
      const best = Math.min(...scored.map(({ steps }) => steps));
      if (Number.isFinite(best))
        options = scored.filter(({ steps }) => steps === best).map(({ id }) => id);
    } else {
      options = [
        ...preferEldritchPowerMoveOptions(
          movementAreas,
          origin.id,
          legal.filter(inRange).map((area) => area.id),
        ),
      ];
      if (options.length === 0) {
        skipped = true;
        // 满员的几何出手位仍参与靠近评分；容量只限制本次最终落点。
        const scored = legal.map((area) => ({
          id: area.id,
          steps: scoreEldritchPowerApproachSteps(
            movementAreas,
            area.id,
            firing.map((goal) => goal.id),
          ),
        }));
        const best = Math.min(...scored.map((area) => area.steps));
        if (!Number.isFinite(best))
          return rejectBattleCommand(state, "没有容量允许的落点，需核对输入状态");
        options = scored.filter((area) => area.steps === best).map((area) => area.id);
      }
    }
  }
  options = [...preferEldritchPowerMoveOptions(movementAreas, origin.id, options)].sort();
  return {
    battle,
    action,
    actor,
    target,
    origin,
    goal,
    selfAfterMove,
    minRange,
    maxRange,
    inRange,
    options,
    skipped,
    movementAreas,
    unreachable,
  };
}

// 距离规则没有指定同长路线的先后次序。只给出一条最短路线示例，落点仍以玩家选择为准。
function exampleRoute(areas: readonly BattleArea[], from: string, to: string) {
  const queue = [[from]],
    seen = new Set([from]);
  for (const path of queue) {
    const here = path.at(-1)!;
    if (here === to) return path;
    for (const id of areas.find((a) => a.id === here)?.adjacent ?? []) {
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push([...path, id]);
    }
  }
  return [];
}

export function readPreparedMonsterPlan(state: GameState) {
  const battle = state.battle,
    action = battle?.monsterAction;
  if (
    !battle ||
    !action ||
    action.selfAfterMove ||
    battle.shuffleIntents.length ||
    (battle.pending &&
      battle.pending.type !== "monsterMove" &&
      battle.pending.type !== "allTrinkets" &&
      battle.pending.type !== "monsterDisplace")
  )
    return;
  const actor = battle.entities.find((e) => e.id === action.actorId && !e.dead);
  const target = battle.entities.find((e) => e.id === action.targetId && !e.dead);
  const card = battle.monsters?.find((c) => c.id === actor?.monsterCardId);
  if (!actor || !target || !card) return;
  const view = readMonsterAttackView(card, action.skillSlot);
  if (view.status === "refused") return;
  const range = readPrintedRange(view.view);
  if (range.kind !== "exact" && range.kind !== "interval") return;
  const summary = {
    actorId: actor.id,
    targetId: target.id,
    skill: card.skills.find((s) => s.slot === action.skillSlot)?.name,
    slot: action.skillSlot,
    range: range.kind === "exact" ? String(range.distance) : range.min + "–" + range.max,
    distance: distance(battle.areas, actor.areaId, target.areaId),
  };
  if (action.positioned) return { ...summary, positioned: true, routes: [] };
  const plan = movementPlan(state, { type: "moveMonsterToRange", actorId: actor.id });
  if ("state" in plan) return;
  const destinations =
    battle.pending?.type === "monsterDisplace" ? [battle.pending.to] : plan.options;
  return {
    ...summary,
    positioned: false,
    routes: destinations
      .map((to) => exampleRoute(plan.movementAreas, actor.areaId, to))
      .filter((path) => path.length),
  };
}

/** Large 只挤出一名非目标角色。 */
export function moveMonsterToRange(
  state: GameState,
  command: MoveMonsterToRangeCommand,
  chosenArea?: string,
  chosenDisplacement?: string,
): ApplyResult {
  const plan = movementPlan(state, command);
  if ("state" in plan) return plan;
  const {
    battle,
    action,
    actor,
    target,
    origin,
    goal,
    selfAfterMove,
    inRange,
    options,
    movementAreas,
    unreachable,
  } = plan;
  let { skipped } = plan;
  if (chosenArea !== undefined && !options.includes(chosenArea))
    return rejectBattleCommand(state, "选择的怪物移动落点无效");
  if (chosenArea === undefined && options.length > 1) {
    const choice = {
      id: `monster-move:${battle.choiceCursor}`,
      actorId: target.id,
      prompt: goal
        ? "选择最靠近 Experiment Deposit 的合法落点"
        : skipped
          ? "选择最接近出手位置的落点，随后跳过"
          : "选择怪物射程内的合法落点",
      options: options.map((id) => ({ id, label: id })),
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "monsterMove", choice },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  const to = chosenArea ?? options[0]!;
  const destination = battle.areas.find((area) => area.id === to)!;
  if (goal) skipped = !inRange(destination);
  const living = battle.entities.filter((entity) => !entity.dead && entity.id !== actor.id);
  const slots = (entity: typeof actor) => (entity.side === "hero" ? 1 : entity.stanceSlots!);
  const occupancy = (areaId: string) =>
    living
      .filter((entity) => entity.areaId === areaId)
      .reduce((sum, entity) => sum + slots(entity), 0);
  let displaced: MonsterPositionedEvent["displaced"];
  if (to !== origin.id && occupancy(to) + actor.stanceSlots! > destination.capacity!) {
    const adjacent = destination.adjacent.map((id) => battle.areas.find((area) => area.id === id));
    if (
      adjacent.some((area) => !area || !Number.isSafeInteger(area.capacity) || area.capacity! < 0)
    )
      return rejectBattleCommand(state, "挤出相邻区域缺少已核实容量");
    const eligible = living.filter(
      (entity) =>
        entity.areaId === to &&
        entity.id !== target.id &&
        (actor.stanceSlots === 2 ||
          (!isSmallMonster(battle, actor) && isSmallMonster(battle, entity))) &&
        occupancy(to) + actor.stanceSlots! - slots(entity) <=
          destination.capacity! + (actor.stanceSlots === 2 ? 1 : 0),
    );
    const candidates = eligible
      .flatMap((entity) =>
        adjacent
          .filter(
            (area) =>
              occupancy(area!.id) + slots(entity) <= area!.capacity! &&
              checkPackAreaEntryAllowed(battle.entities, entity, area!.id).allowed,
          )
          .map((area) => ({ id: `${entity.id}->${area!.id}`, entityId: entity.id, to: area!.id })),
      )
      .sort((a, b) => compareCodeUnits(a.id, b.id));
    if (!candidates.length)
      return rejectDisplacement(
        state,
        to,
        eligible.length
          ? "noDestination"
          : target.areaId === to && !living.some((e) => e.areaId === to && e.id !== target.id)
            ? "targetOnly"
            : "noCandidate",
      );
    if (
      chosenDisplacement !== undefined &&
      !candidates.some((candidate) => candidate.id === chosenDisplacement)
    )
      return rejectBattleCommand(state, "选择的挤出角色或区域无效");
    if (chosenDisplacement === undefined && candidates.length > 1) {
      const choice = {
        id: `monster-displace:${battle.choiceCursor}`,
        actorId: target.id,
        prompt:
          actor.stanceSlots === 2
            ? "选择一名非攻击目标角色及其有空间的相邻区域"
            : "选择一只 Small 及其有空间的相邻区域",
        options: candidates.map((candidate) => ({
          id: candidate.id,
          label: `挤出 ${candidate.entityId} → 区域 ${candidate.to}`,
        })),
      };
      return {
        state: {
          ...state,
          battle: {
            ...battle,
            choiceCursor: battle.choiceCursor + 1,
            pending: { type: "monsterDisplace", choice, to },
          },
        },
        events: [],
        pendingChoice: choice,
      };
    }
    const selected =
      candidates.find((candidate) => candidate.id === chosenDisplacement) ?? candidates[0]!;
    displaced = { entityId: selected.entityId, from: to, to: selected.to };
  }
  const next: GameState = runPackAfterMonsterPositioned({
    ...state,
    battle: {
      ...battle,
      pending: null,
      monsterAction: { ...action, positioned: true },
      entities: clearAncestorConditions(
        battle.areas,
        battle.entities.map((entity) =>
          entity.id === actor.id
            ? { ...entity, areaId: to }
            : entity.id === displaced?.entityId
              ? { ...entity, areaId: displaced.to }
              : entity,
        ),
      ),
    },
  });
  const event: MonsterPositionedEvent = {
    type: "monsterPositioned",
    actorId: actor.id,
    targetId: target.id,
    from: origin.id,
    to,
    steps: distance(movementAreas, origin.id, to)!,
    skipped,
    ...(displaced ? { displaced } : {}),
    message: unreachable
      ? "几何出手位置完全不可达，原地跳过剩余回合"
      : goal
        ? skipped
          ? "向 Experiment Deposit 移动，目标在射程外"
          : "向 Experiment Deposit 移动"
        : skipped
          ? "按 Speed 靠近出手位置并跳过剩余回合"
          : "已按射程完成 Speed 定位",
  };
  let positionedResult: ApplyResult = { state: next, events: [event] };
  if (displaced) {
    const tele = applyHeroAreaEntryEffects(
      positionedResult.state,
      displaced.entityId,
      [displaced.to],
      positionedResult.events,
    );
    if (
      tele.events.some((e) => e.type === "commandRefused") ||
      tele.state.battle?.encounter?.turn.type === "finished" ||
      tele.state.battle?.encounter?.turn.type === "halted"
    )
      return tele;
    positionedResult = tele;
  }
  if (selfAfterMove) {
    const self = finishMonsterSelfAfterMove(positionedResult.state);
    return { ...self, events: [...positionedResult.events, ...self.events] };
  }
  if (!skipped) return positionedResult;
  const finished = applyEncounterCommand(positionedResult.state, {
    type: "finishMonsterTurn",
    actorId: actor.id,
  });
  return { ...finished, events: [...positionedResult.events, ...finished.events] };
}
