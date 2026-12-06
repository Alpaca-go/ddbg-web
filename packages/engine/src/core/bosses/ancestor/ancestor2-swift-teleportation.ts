import { ANCESTOR_SECOND_FORM } from "../../../../../data/src/core/bosses/ancestor/ancestor";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import {
  rejectBattleCommand,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import type { SkillStance } from "../../heroes/hero-skill";
import { FINAL_BATTLE_MONSTER_STANCE_AREAS } from "../final/final-battle-deploy";
import { readFinalFormSequence } from "../final/final-form-sequence";
import { isAbsoluteNothingnessEntity } from "./ancestor2-absolute-nothingness";

export const ANCESTOR_2_MONSTER_CARD_ID = ANCESTOR_SECOND_FORM.cardId;

const STANCE_ORDER: readonly SkillStance[] = ["aggressive", "defensive", "ranged", "support"];

function ancestor2Active(state: GameState): boolean {
  const sequence = readFinalFormSequence(state);
  return sequence?.current?.id === "ancestor2" && sequence.progress.status === "fighting";
}

function livingMonsters(battle: BattleState): BattleEntity[] {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

/** R-285：Absolute Nothingness 为区域占位棋子，不阻挡怪物姿态轨，只计入区域容量。 */
function occupiedMonsterStanceIndexes(battle: BattleState, excludeEntityId?: string): Set<number> {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    if (excludeEntityId && entity.id === excludeEntityId) continue;
    if (isAbsoluteNothingnessEntity(entity)) continue;
    const start = STANCE_ORDER.indexOf(entity.stance!);
    if (start < 0) continue;
    const width = entity.stanceSlots ?? 1;
    for (let slot = start; slot < start + width; slot += 1) occupied.add(slot);
  }
  return occupied;
}

function occupiedAreaCapacity(
  battle: BattleState,
  areaId: string,
  excludeEntityId?: string,
): number {
  return battle.entities
    .filter((entity) => !entity.dead && entity.areaId === areaId && entity.id !== excludeEntityId)
    .reduce((sum, entity) => sum + (entity.side === "hero" ? 1 : (entity.stanceSlots ?? 1)), 0);
}

export function swiftTeleportStanceFromDie(die: number): SkillStance | null {
  return ANCESTOR_SECOND_FORM.swiftTeleportation[die - 1] ?? null;
}

/** R-285：大型怪（2 格）掷出 7–9 传至 Support 区时，姿态轨暂定落位于 Ranged + Support。 */
function resolvedTeleportStance(stance: SkillStance, width: 1 | 2): SkillStance {
  if (width === 2 && stance === "support") return "ranged";
  return stance;
}

function canOccupyMonsterStance(occupied: Set<number>, width: 1 | 2, stance: SkillStance): boolean {
  const start = STANCE_ORDER.indexOf(stance);
  if (start < 0 || start + width > STANCE_ORDER.length) return false;
  for (let slot = start; slot < start + width; slot += 1) {
    if (occupied.has(slot)) return false;
  }
  return true;
}

function rollSwiftTeleportDie(
  battle: BattleState,
  seed: number,
): { readonly battle: BattleState; readonly die: number; readonly events: readonly GameEvent[] } {
  const die = nextBattleRoll(seed, battle.rngCursor);
  return {
    die,
    battle: { ...battle, rngCursor: battle.rngCursor + 1 },
    events: [
      {
        type: "dungeonUpdated",
        message: `Ancestor 2 · Swift Teleportation：d10=${die}`,
      },
    ],
  };
}

function applySwiftTeleportToStance(
  battle: BattleState,
  actor: BattleEntity,
  stance: SkillStance,
): {
  readonly battle: BattleState;
  readonly moved: boolean;
  readonly events: readonly GameEvent[];
} {
  const width = (actor.stanceSlots ?? 1) as 1 | 2;
  const areaId = FINAL_BATTLE_MONSTER_STANCE_AREAS[stance];
  const targetArea = battle.areas.find((area) => area.id === areaId);
  if (
    !targetArea ||
    !Number.isSafeInteger(targetArea.capacity) ||
    targetArea.capacity! < 0 ||
    occupiedAreaCapacity(battle, areaId, actor.id) + width > targetArea.capacity!
  ) {
    return {
      battle,
      moved: false,
      events: [
        {
          type: "dungeonUpdated",
          message: `Ancestor 2 · Swift Teleportation：目标区域 ${areaId} 容量已满，留原地`,
        },
      ],
    };
  }
  const effectiveStance = resolvedTeleportStance(stance, width);
  const occupied = occupiedMonsterStanceIndexes(battle, actor.id);
  if (!canOccupyMonsterStance(occupied, width, effectiveStance)) {
    return {
      battle,
      moved: false,
      events: [
        {
          type: "dungeonUpdated",
          message: `Ancestor 2 · Swift Teleportation：${effectiveStance} 姿态轨无连续空位，不移动`,
        },
      ],
    };
  }
  const entities = battle.entities.map((entity) =>
    entity.id === actor.id ? { ...entity, stance: effectiveStance, areaId } : entity,
  );
  return {
    battle: { ...battle, entities },
    moved: true,
    events: [
      {
        type: "dungeonUpdated",
        message: `Ancestor 2 · Swift Teleportation：${actor.id} → ${effectiveStance}（${areaId}）`,
      },
    ],
  };
}

function resolveAncestor2ActorForSwiftTeleport(
  state: GameState,
  actorId: string,
): { readonly battle: BattleState; readonly actor: BattleEntity } | ApplyResult {
  const battle = state.battle;
  if (!battle?.encounter) return rejectBattleCommand(state, "尚未进入战斗回合");
  if (!ancestor2Active(state))
    return rejectBattleCommand(state, "Swift Teleportation 仅适用于最终战 Ancestor 2 形态");
  const turn = battle.encounter.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, "Swift Teleportation 须在 Ancestor 2 怪物行动后执行");
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.monsterCardId !== ANCESTOR_2_MONSTER_CARD_ID
  )
    return rejectBattleCommand(state, "仅 Ancestor 2 实体可 Swift Teleportation");
  return { battle, actor };
}

function runSwiftTeleportation(state: GameState, actorId: string): ApplyResult {
  const resolved = resolveAncestor2ActorForSwiftTeleport(state, actorId);
  if ("events" in resolved) return resolved;
  const { battle, actor } = resolved;

  const rolled = rollSwiftTeleportDie(battle, state.seed);
  const targetStance = swiftTeleportStanceFromDie(rolled.die);
  if (!targetStance) {
    return {
      state: { ...state, battle: rolled.battle },
      events: [
        ...rolled.events,
        {
          type: "dungeonUpdated",
          message: "Ancestor 2 · Swift Teleportation：10 不传送",
        },
      ],
    };
  }

  const placed = applySwiftTeleportToStance(rolled.battle, actor, targetStance);
  return {
    state: { ...state, battle: placed.battle },
    events: [...rolled.events, ...placed.events],
  };
}

/**
 * 显式命令：Ancestor 2 结束一次行动后掷 d10 并尝试传送（不代替 finishTurn）。
 */
export function applyAncestor2SwiftTeleportation(state: GameState, actorId: string): ApplyResult {
  return runSwiftTeleportation(state, actorId);
}

/** `finishTurn`：Ancestor 2 每次结束行动后落骰并尝试传送（与显式命令共用 RNG 规则）。 */
export function bumpAncestor2SwiftTeleportationAfterAction(
  state: GameState,
  actorId: string,
): GameState {
  if (!ancestor2Active(state)) return state;
  const battle = state.battle;
  if (!battle?.encounter) return state;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.dead ||
    actor.side !== "monster" ||
    actor.monsterCardId !== ANCESTOR_2_MONSTER_CARD_ID
  )
    return state;

  const rolled = rollSwiftTeleportDie(battle, state.seed);
  const targetStance = swiftTeleportStanceFromDie(rolled.die);
  if (!targetStance) return { ...state, battle: rolled.battle };

  const placed = applySwiftTeleportToStance(rolled.battle, actor, targetStance);
  return { ...state, battle: placed.battle };
}

export type ApplyAncestor2SwiftTeleportationCommand = {
  readonly type: "applyAncestor2SwiftTeleportation";
  readonly actorId: string;
};
