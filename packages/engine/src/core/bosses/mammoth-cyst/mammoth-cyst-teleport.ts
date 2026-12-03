import { TELEPORT_SLOT } from "../../../../../data/src/core/bosses/mammoth-cyst/mammoth-cyst";
import { MAMMOTH_TELEPORT_AREAS } from "../../../../../data/src/core/tiles/darkest-11-mammoth-cyst-room-tile";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { MonsterSkillResolvedEvent } from "../../../shared/core/command";
import { nextBattleRoll } from "../../../shared/dungeon/encounter";
import { MAMMOTH_CYST_WHITE_CELL_SUMMON_CARD_ID } from "./darkest-mammoth-cyst-combat-runtime";
import { mammothCystProductionCombatActive } from "./mammoth-cyst-i-deploy";

export const WHITE_CELL_TELEPORT_SKILL_SLOT = TELEPORT_SLOT;

export function mammothTeleportTargetArea(roll: number): string | null {
  if (!Number.isSafeInteger(roll)) return null;
  return (
    MAMMOTH_TELEPORT_AREAS.find(([, first, last]) => first <= roll && roll <= last)?.[0] ?? null
  );
}

function areaVacancy(
  battle: NonNullable<GameState["battle"]>,
  areaId: string,
): { readonly free: number; readonly areaExists: boolean } {
  const area = battle.areas.find((a) => a.id === areaId);
  if (!area || !Number.isSafeInteger(area.capacity)) return { free: 0, areaExists: false };
  const occupied = battle.entities
    .filter((e) => !e.dead && e.areaId === areaId)
    .reduce((sum, e) => sum + (e.side === "hero" ? 1 : (e.stanceSlots ?? 1)), 0);
  return { free: Math.max(0, area.capacity! - occupied), areaExists: true };
}

/**
 * R-195：White Cell Stalk 的 Teleport 命中英雄后掷 d10，把英雄放进对应紫星区。
 * 只移动区域、不移动姿态轨；落点满员时按 §6.7 位移截断（不移动）；不额外结算尖刺/伤害。
 */
export function chainWhiteCellTeleportAfterMonsterSkill(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  if (result.events.some((e) => e.type === "commandRefused")) return result;
  const state = result.state;
  const battle = state.battle!;
  if (!mammothCystProductionCombatActive(state)) return result;
  if (
    resolved.actorDead ||
    resolved.skillSlot !== WHITE_CELL_TELEPORT_SKILL_SLOT ||
    resolved.resolution.outcome === "miss"
  )
    return result;
  const actor = battle.entities.find((e) => e.id === resolved.actorId);
  const target = battle.entities.find((e) => e.id === resolved.resolution.targetId);
  if (
    !actor ||
    actor.dead ||
    actor.monsterCardId !== MAMMOTH_CYST_WHITE_CELL_SUMMON_CARD_ID ||
    !target ||
    target.side !== "hero" ||
    target.dead
  )
    return result;
  const roll = nextBattleRoll(state.seed, battle.rngCursor);
  const areaId = mammothTeleportTargetArea(roll);
  if (!areaId) return rejectBattleCommand(state, "White Cell Teleport d10 无效");
  const { free, areaExists } = areaVacancy(battle, areaId);
  if (!areaExists) return rejectBattleCommand(state, "White Cell Teleport 紫星区不在几何内");
  const alreadyThere = target.areaId === areaId;
  const truncated = !alreadyThere && free < 1;
  const moved =
    alreadyThere || truncated
      ? battle.entities
      : battle.entities.map((e) => (e.id === target.id ? { ...e, areaId } : e));
  const note = alreadyThere
    ? "（已在落点，不移动）"
    : truncated
      ? "（满区，位移截断，不移动）"
      : "";
  return {
    state: {
      ...state,
      battle: { ...battle, entities: moved, rngCursor: battle.rngCursor + 1 },
    },
    events: [
      ...result.events,
      {
        type: "dungeonUpdated",
        message: `White Cell Teleport：d10=${roll}→${areaId}${note}`,
      },
    ],
  };
}
