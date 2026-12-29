import type { HeroSkillResolution, SkillHealthEffect } from "../../core/heroes/hero-skill";
import { rejectBattleCommand } from "../../shared/battle/reject-battle-command";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { warrensMechanicsActive } from "../mechanics";
import { readCompletedWarrensOrdinaryRule, warrensRoomEffectActive } from "./room-active-effect";
import { readWarrensRoomEffect, warrensAreaTagged } from "./room-effect-helpers";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function readWarrensWeaponryRule(dungeon: GameState["dungeon"]) {
  return (
    readWarrensStygianRule(dungeon, "infectedWeaponry") ??
    readCompletedWarrensOrdinaryRule(dungeon, "infectedWeaponry")
  );
}

export function warrensRoomAttackBonus(state: GameState, actorId: string): number {
  const rule = readWarrensWeaponryRule(state.dungeon);
  const battle = state.battle;
  const actor = battle?.entities.find((e) => e.id === actorId);
  if (
    !rule ||
    !battle ||
    actor?.side !== "monster" ||
    !warrensMechanicsActive(state) ||
    !warrensAreaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return 0;
  return "bonusDamagePerLevel" in rule
    ? rule.bonusDamagePerLevel * (state.dungeon?.explorationSetup?.dungeonLevel ?? 0)
    : rule.bonusDamage;
}

export function adjustWarrensMonsterSkillHealthEffects(
  state: GameState,
  actorId: string,
  healthEffects: readonly SkillHealthEffect[],
): readonly SkillHealthEffect[] {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "infectedWeaponry"))
    return healthEffects;
  const effect = readWarrensRoomEffect(state, "infectedWeaponry");
  if (!effect) return healthEffects;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    !warrensAreaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return healthEffects;
  if (readWarrensWeaponryRule(state.dungeon)) return healthEffects;
  return healthEffects.map((row) => {
    if (row.side !== "hero" || row.effect.type !== "wounds" || row.effect.amounts[0] === undefined)
      return row;
    return {
      ...row,
      effect: {
        ...row.effect,
        amounts: [row.effect.amounts[0] + effect.bonusDamage, ...row.effect.amounts.slice(1)],
      },
    };
  });
}

export function addWarrensWeaponryBleed(
  state: GameState,
  actorId: string,
  resolution: HeroSkillResolution,
): HeroSkillResolution {
  const dungeon = state.dungeon;
  const battle = state.battle;
  if (
    !dungeon?.warrensGameplayRules ||
    !battle ||
    !warrensMechanicsActive(state) ||
    resolution.damageDealt === null
  )
    return resolution;
  const rule = readWarrensWeaponryRule(dungeon);
  const actor = battle.entities.find((e) => e.id === actorId);
  const target = battle.entities.find((e) => e.id === resolution.targetId);
  if (
    !rule ||
    actor?.side !== "monster" ||
    target?.side !== "hero" ||
    !warrensAreaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return resolution;
  return {
    ...resolution,
    targetStatusEffects: [
      ...(resolution.targetStatusEffects ?? []),
      ...Array.from({ length: rule.bleedStacks }, () => ({
        kind: "bleed" as const,
        amount: 1,
        duration: rule.bleedDuration,
      })),
    ],
  };
}

/** 旧命令日志的位移后效果。新战役随命中的攻击一起结算。 */
export function applyWarrensInfectedWeaponryBleed(
  state: GameState,
  actorId: string,
  targetId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "infectedWeaponry"))
    return null;
  const effect = readWarrensRoomEffect(state, "infectedWeaponry");
  if (!effect) return null;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    !warrensAreaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return null;
  const target = battle.entities.find((e) => e.id === targetId);
  if (!target || target.dead || target.side !== "hero") return null;
  const bleed = readWarrensStygianRule(state.dungeon, "infectedWeaponry") ?? effect;
  const resolution = fixedDamageResolution(target, "area:warrensInfectedWeaponry");
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: Array.from({ length: bleed.bleedStacks }, () => ({
          kind: "bleed" as const,
          amount: 1,
          duration: bleed.bleedDuration,
        })),
      },
    ],
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [
      ...events,
      ...statuses.events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensInfectedWeaponryBleed",
        message: `Infected Weaponry：目标 ${bleed.bleedStacks}×流血 ${bleed.bleedDuration}t`,
      },
    ],
  };
}
