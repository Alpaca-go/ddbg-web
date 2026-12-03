import { hasTemplarPitToss } from "../../../../../data/src/core/bosses/templars/templars";
import { TEMPLARS_SPIKE_AREAS } from "../../../../../data/src/core/tiles/darkest-09-templars-spikes";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import type { BattleState } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { MonsterSkillResolvedEvent } from "../../../shared/core/command";
import { nextBattleRoll } from "../../../shared/dungeon/encounter";
import {
  TEMPLAR_BODY_SLAM_SKILL_SLOT,
  TEMPLAR_IMPALER_MONSTER_CARD_ID,
} from "./darkest-templars-skills-acc";
import { templarsProductionCombatActive } from "./templars-i-deploy";

export function templarsPitTossTargetArea(roll: number): string | null {
  if (!Number.isSafeInteger(roll)) return null;
  return TEMPLARS_SPIKE_AREAS.find(({ min, max }) => roll >= min && roll <= max)?.areaId ?? null;
}

export function templarAttackTriggersPitToss(
  card: MonsterCardView | undefined,
  slot: number,
  cardId: string | undefined = card?.id,
): boolean {
  const attack = card?.skills.find((skill) => skill.slot === slot)?.rules?.coreAttack;
  if (attack !== undefined) return hasTemplarPitToss(attack);
  return cardId === TEMPLAR_IMPALER_MONSTER_CARD_ID && slot === TEMPLAR_BODY_SLAM_SKILL_SLOT;
}

function areaVacancy(
  battle: NonNullable<GameState["battle"]>,
  areaId: string,
): { readonly free: number; readonly areaExists: boolean } {
  const area = battle.areas.find((a) => a.id === areaId);
  if (!area || !Number.isSafeInteger(area.capacity)) return { free: 0, areaExists: false };
  const occupied = battle.entities
    .filter((e) => !e.dead && e.areaId === areaId)
    .reduce((sum, e) => sum + (e.side === "hero" ? 1 : e.stanceSlots!), 0);
  return { free: Math.max(0, area.capacity! - occupied), areaExists: true };
}

function stripDeferTemplarsPitToss(battle: BattleState): BattleState {
  if (!battle.deferTemplarsPitToss) return battle;
  const rest = { ...battle };
  delete rest.deferTemplarsPitToss;
  return rest;
}

/**
 * Body Slam 命中且目标存活：掷 d10，若 Pit 有空间则英雄落入橙星区；满区不移动。
 * Pit Toss 不触发尖刺伤害；英雄未因本技能位移则不视为「进入」尖刺区。
 */
export function chainTemplarImpalerBodySlamPitTossAfterMonsterSkill(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  if (result.events.some((e) => e.type === "commandRefused")) return result;
  let battle = result.state.battle!;
  battle = stripDeferTemplarsPitToss(battle);
  const resultStripped: ApplyResult =
    battle === result.state.battle! ? result : { ...result, state: { ...result.state, battle } };
  if (!templarsProductionCombatActive(resultStripped.state)) return resultStripped;
  if (resolved.actorDead || resolved.resolution.outcome === "miss") return resultStripped;
  const actor = battle.entities.find((e) => e.id === resolved.actorId);
  const target = battle.entities.find((e) => e.id === resolved.resolution.targetId);
  if (
    !actor ||
    actor.dead ||
    !templarAttackTriggersPitToss(
      battle.monsters?.find(({ id }) => id === actor.monsterCardId),
      resolved.skillSlot,
      actor.monsterCardId,
    ) ||
    !target ||
    target.side !== "hero" ||
    target.dead
  )
    return resultStripped;
  const roll = nextBattleRoll(resultStripped.state.seed, battle.rngCursor);
  const pitArea = templarsPitTossTargetArea(roll);
  if (!pitArea) return rejectBattleCommand(resultStripped.state, "Pit Toss d10 无效");
  const { free, areaExists } = areaVacancy(battle, pitArea);
  if (!areaExists) return rejectBattleCommand(resultStripped.state, "Pit Toss 橙星区不在几何内");
  const pitIgnored = free < 1;
  const entities = pitIgnored
    ? battle.entities
    : battle.entities.map((e) => (e.id === target.id ? { ...e, areaId: pitArea } : e));
  return {
    state: {
      ...resultStripped.state,
      battle: {
        ...battle,
        entities,
        rngCursor: battle.rngCursor + 1,
      },
    },
    events: [
      ...resultStripped.events,
      {
        type: "dungeonUpdated",
        message: `Templar Impaler · Pit Toss：d10=${roll}→${pitArea}${pitIgnored ? "（满区 ignore，不移动）" : ""}`,
      },
    ],
  };
}
