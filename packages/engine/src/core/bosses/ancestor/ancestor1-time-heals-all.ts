import {
  ANCESTOR_FIRST_FORM,
  TIME_HEALS_ALL,
} from "../../../../../data/src/core/bosses/ancestor/ancestor";
import {
  distance,
  rejectBattleCommand,
  type BattleArea,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import { createRng } from "../../../shared/core/rng";
import { compareCodeUnits } from "../../../shared/core/stable-json";
import { finishTurn } from "../../../shared/dungeon/encounter";
import type { SkillStance } from "../../heroes/hero-skill";
import { readCoreMonsterNoAcc } from "../../../shared/core/monster-skill";
import { clearAncestorConditions } from "../../rooms/ruins-07-tomb-of-ancestor-battle";
import { readFinalFormSequence } from "../final/final-form-sequence";

export const ANCESTOR_1_MONSTER_CARD_ID = ANCESTOR_FIRST_FORM.cardId;
export const TIME_HEALS_ALL_SKILL_SLOT = TIME_HEALS_ALL.slot;
export const TIME_HEALS_ALL_HEAL_AMOUNT = TIME_HEALS_ALL.effects[0].amount;

const STANCE_ORDER: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];
const ELEVATION_HEIGHT: Record<BattleArea["elevation"], number> = {
  low: 0,
  normal: 1,
  high: 2,
};

function pickSeededIndex(seed: number, cursor: number, count: number): number {
  const rng = createRng(seed);
  for (let i = 0; i < cursor; i += 1) rng.next();
  return Math.floor(rng.next() * count);
}

function ancestor1Active(state: GameState): boolean {
  const sequence = readFinalFormSequence(state);
  return sequence?.current?.id === "ancestor1" && sequence.progress.status === "fighting";
}

function livingMonsters(battle: BattleState): BattleEntity[] {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function occupiedMonsterStanceIndexes(battle: BattleState): Set<number> {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    const start = STANCE_ORDER.indexOf(entity.stance!);
    if (start < 0) continue;
    const width = entity.stanceSlots ?? 1;
    for (let slot = start; slot < start + width; slot += 1) occupied.add(slot);
  }
  return occupied;
}

function allMonsterStanceSlotsOccupied(battle: BattleState): boolean {
  const occupied = occupiedMonsterStanceIndexes(battle);
  return STANCE_ORDER.every((_, index) => occupied.has(index));
}

function ancestor1Actor(
  state: GameState,
  actorId: string,
): { readonly battle: BattleState; readonly actor: BattleEntity } | ApplyResult {
  const battle = state.battle;
  if (!battle?.encounter) return rejectBattleCommand(state, "尚未进入战斗回合");
  if (!ancestor1Active(state))
    return rejectBattleCommand(state, "Time Heals All 仅适用于最终战 Ancestor 1 形态");
  const turn = battle.encounter.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, "Time Heals All 须于 Ancestor 1 怪物回合执行");
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.monsterCardId !== ANCESTOR_1_MONSTER_CARD_ID
  )
    return rejectBattleCommand(state, "仅 Ancestor 1 实体可执行 Time Heals All");
  if (!allMonsterStanceSlotsOccupied(battle))
    return rejectBattleCommand(state, "Time Heals All：怪物姿态轨须全部占用");
  return { battle, actor };
}

function selectMostWoundedAlly(
  state: GameState,
  battle: BattleState,
  actor: BattleEntity,
):
  | {
      readonly target: BattleEntity;
      readonly maxRange: number;
      readonly speed: number;
      readonly rngCursor: number;
    }
  | ApplyResult {
  const card = battle.monsters?.find((entry) => entry.id === actor.monsterCardId);
  if (!card) return rejectBattleCommand(state, "Ancestor 1 战斗目录缺失");
  const skills = card.skills.filter(({ slot }) => slot === TIME_HEALS_ALL.slot);
  const skill = skills[0];
  if (skills.length !== 1 || !skill)
    return rejectBattleCommand(state, "Ancestor 1 缺少唯一的 Time Heals All");
  const approved = readCoreMonsterNoAcc(card, TIME_HEALS_ALL.slot);
  if (skill.rules?.coreNoAcc && !approved)
    return rejectBattleCommand(state, "Time Heals All 缺少核准的治疗规则");
  if (card.verification.unverified) return rejectBattleCommand(state, "未验证的怪物卡不选目标");

  const allies = livingMonsters(battle).sort((a, b) => compareCodeUnits(a.id, b.id));
  if (!allies.length) return rejectBattleCommand(state, "Time Heals All：无存活友方目标");
  if (!battle.areas.some((area) => area.id === actor.areaId))
    return rejectBattleCommand(state, "怪物区域不在战场几何内");
  for (const monster of allies) {
    if (!battle.areas.some((area) => area.id === monster.areaId))
      return rejectBattleCommand(state, "怪物区域不在战场几何内");
    if (!Number.isInteger(monster.wounds) || monster.wounds < 0)
      return rejectBattleCommand(state, "Time Heals All 需要已核实的友方伤口数值");
  }

  // R-284：优先选 Most Wounded；受伤相同按最近距离收窄，同距离再以种子随机决定。
  const maxWounds = Math.max(...allies.map((monster) => monster.wounds));
  let candidates = allies.filter((monster) => monster.wounds === maxWounds);
  if (candidates.length > 1) {
    const withDist = candidates.map((monster) => ({
      monster,
      dist: distance(battle.areas, actor.areaId, monster.areaId),
    }));
    const finite = withDist.filter((entry) => entry.dist !== null);
    if (finite.length > 0) {
      const minDist = Math.min(...finite.map((entry) => entry.dist!));
      candidates = finite.filter((entry) => entry.dist === minDist).map((entry) => entry.monster);
    }
  }
  let rngCursor = battle.rngCursor;
  let target = candidates[0]!;
  if (candidates.length > 1) {
    target = candidates[pickSeededIndex(state.seed, rngCursor, candidates.length)]!;
    rngCursor += 1;
  }

  const maxRange =
    approved?.rule && "range" in approved.rule ? approved.rule.range : TIME_HEALS_ALL.rule.range;
  const speed = card.speed ?? 0;
  return { target, maxRange, speed, rngCursor };
}

/**
 * R-284：姿态轨全满时强制使用 Time Heals All：
 * 照 R-023 先锁定 Most Wounded 友方；超出射程 1 时按 Speed 向射程内移动，
 * 到达射程内则治疗 10，否则尽量靠近后结束行动。多个同等候选以种子随机决定。
 */
export function applyAncestor1TimeHealsAll(state: GameState, actorId: string): ApplyResult {
  const resolved = ancestor1Actor(state, actorId);
  if ("events" in resolved) return resolved;
  const { battle, actor } = resolved;

  const targetPick = selectMostWoundedAlly(state, battle, actor);
  if ("events" in targetPick) return targetPick;
  const { target, maxRange, speed } = targetPick;
  let rngCursor = targetPick.rngCursor;

  if (target.dead || target.side !== "monster" || target.life === undefined)
    return rejectBattleCommand(state, "Time Heals All 目标无效");

  const origin = battle.areas.find((area) => area.id === actor.areaId)!;
  const targetArea = battle.areas.find((area) => area.id === target.areaId)!;
  const inRange = (area: BattleArea): boolean => {
    const steps = distance(battle.areas, area.id, targetArea.id);
    return (
      steps !== null &&
      steps <=
        maxRange +
          (ELEVATION_HEIGHT[area.elevation] > ELEVATION_HEIGHT[targetArea.elevation] ? 1 : 0)
    );
  };

  let destAreaId = origin.id;
  let canHeal = inRange(origin);
  let movedSteps = 0;

  if (!canHeal) {
    if (!Number.isSafeInteger(speed) || speed < 0)
      return rejectBattleCommand(state, "缺少已核实 Speed 非负整数");
    const firing = battle.areas.filter(inRange);
    const reachableGoals = firing.filter(
      (area) => distance(battle.areas, origin.id, area.id) !== null,
    );
    if (reachableGoals.length > 0) {
      const livingOthers = battle.entities.filter(
        (entity) => !entity.dead && entity.id !== actor.id,
      );
      if (
        livingOthers.some(
          (entity) =>
            entity.side === "monster" && entity.stanceSlots !== 1 && entity.stanceSlots !== 2,
        )
      )
        return rejectBattleCommand(state, "缺少占格数，不能猜容量占用");
      const actorSlots = actor.stanceSlots ?? 1;
      const reachable = battle.areas.filter((area) => {
        const steps = distance(battle.areas, origin.id, area.id);
        return steps !== null && steps <= speed;
      });
      if (reachable.some((area) => !Number.isSafeInteger(area.capacity) || area.capacity! < 0))
        return rejectBattleCommand(state, "移动候选区域缺少已核实容量");
      const occupied = (areaId: string) =>
        livingOthers
          .filter((entity) => entity.areaId === areaId)
          .reduce((sum, entity) => sum + (entity.side === "hero" ? 1 : entity.stanceSlots!), 0);
      const legal = reachable
        .filter((area) => area.id === origin.id || occupied(area.id) + actorSlots <= area.capacity!)
        .sort((a, b) => compareCodeUnits(a.id, b.id));

      const inRangeLegal = legal.filter(inRange);
      if (inRangeLegal.length > 0) {
        const minMoveSteps = Math.min(
          ...inRangeLegal.map((area) => distance(battle.areas, origin.id, area.id)!),
        );
        const bestAreas = inRangeLegal.filter(
          (area) => distance(battle.areas, origin.id, area.id) === minMoveSteps,
        );
        if (bestAreas.length > 1) {
          destAreaId = bestAreas[pickSeededIndex(state.seed, rngCursor, bestAreas.length)]!.id;
          rngCursor += 1;
        } else {
          destAreaId = bestAreas[0]!.id;
        }
        movedSteps = minMoveSteps;
        canHeal = true;
      } else {
        const scored = legal
          .map((area) => ({
            area,
            distToGoal: Math.min(
              ...reachableGoals.map(
                (goal) => distance(battle.areas, area.id, goal.id) ?? Number.POSITIVE_INFINITY,
              ),
            ),
          }))
          .filter((entry) => Number.isFinite(entry.distToGoal));
        if (scored.length > 0) {
          const minDistToGoal = Math.min(...scored.map((entry) => entry.distToGoal));
          const bestApproach = scored
            .filter((entry) => entry.distToGoal === minDistToGoal)
            .map((entry) => entry.area);
          if (bestApproach.length > 1) {
            destAreaId =
              bestApproach[pickSeededIndex(state.seed, rngCursor, bestApproach.length)]!.id;
            rngCursor += 1;
          } else {
            destAreaId = bestApproach[0]!.id;
          }
          movedSteps = distance(battle.areas, origin.id, destAreaId) ?? 0;
        }
      }
    }
  }

  let entities = battle.entities;
  if (destAreaId !== origin.id) {
    entities = clearAncestorConditions(
      battle.areas,
      entities.map((entity) =>
        entity.id === actor.id ? { ...entity, areaId: destAreaId } : entity,
      ),
    );
  }
  const events: GameEvent[] = [];
  if (destAreaId !== origin.id) {
    events.push({
      type: "monsterPositioned",
      actorId: actor.id,
      targetId: target.id,
      from: origin.id,
      to: destAreaId,
      steps: movedSteps,
      skipped: !canHeal,
      message: canHeal
        ? `Ancestor 1 · Time Heals All：移动至 ${destAreaId}（射程内）`
        : `Ancestor 1 · Time Heals All：靠近目标至 ${destAreaId}，仍超出射程`,
    });
  }

  if (canHeal) {
    const liveTarget = entities.find((entity) => entity.id === target.id)!;
    const wounds = Math.max(0, liveTarget.wounds - TIME_HEALS_ALL_HEAL_AMOUNT);
    entities = entities.map((entity) =>
      entity.id === liveTarget.id ? { ...entity, wounds } : entity,
    );
    events.push({
      type: "dungeonUpdated",
      message: `Ancestor 1 · Time Heals All：${liveTarget.id} 治疗 ${liveTarget.wounds - wounds}`,
    });
  } else {
    events.push({
      type: "dungeonUpdated",
      message: `Ancestor 1 · Time Heals All：${target.id} 超出射程，靠近后结束行动`,
    });
  }

  const nextBattle: BattleState = {
    ...battle,
    entities,
    rngCursor,
    monsterAction: null,
  };
  return finishTurn({ ...state, battle: nextBattle }, actorId, events);
}

export type ApplyAncestor1TimeHealsAllCommand = {
  readonly type: "applyAncestor1TimeHealsAll";
  readonly actorId: string;
};
