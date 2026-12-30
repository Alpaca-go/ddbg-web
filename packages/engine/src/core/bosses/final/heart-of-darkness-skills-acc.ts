import { HEART_OF_DARKNESS_ATTACKS } from "../../../../../data/src/core/bosses/final/heart-of-darkness";
import {
  distance,
  rejectBattleCommand,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { playMonsterSkill } from "../../../shared/battle/battle-skill-flow";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { selectMonsterTarget, type MonsterTargetHero } from "../../../shared/core/monster-target";
import { monsterSkillTarget, readMonsterAttackView } from "../../../shared/core/monster-skill";
import {
  HEART_OF_DARKNESS_MONSTER_CARD_ID,
  impendingDoomSkillLabelFromDie,
  impendingDoomSkillSlotFromDie,
} from "./heart-of-darkness-impending-doom";
import { readFinalFormSequence } from "./final-form-sequence";

export const KNOW_THIS_SKILL_SLOT = HEART_OF_DARKNESS_ATTACKS[0].slot;
export const PUNCTURE_SKILL_SLOT = HEART_OF_DARKNESS_ATTACKS[1].slot;
export const DISSOLUTION_SKILL_SLOT = HEART_OF_DARKNESS_ATTACKS[2].slot;

function heartOfDarknessActive(state: GameState): boolean {
  const sequence = readFinalFormSequence(state);
  return sequence?.current?.id === "heartOfDarkness" && sequence.progress.status === "fighting";
}

function resolveHeartOfDarknessActor(
  state: GameState,
  actorId: string,
  skillLabel: string,
): { readonly battle: BattleState; readonly actor: BattleEntity } | ApplyResult {
  const battle = state.battle;
  if (!battle?.encounter) return rejectBattleCommand(state, "尚未进入战斗回合");
  if (!heartOfDarknessActive(state))
    return rejectBattleCommand(state, `${skillLabel} 仅适用于最终战 Heart of Darkness 形态`);
  const turn = battle.encounter.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, `${skillLabel} 须于 Heart of Darkness 怪物回合执行`);
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.monsterCardId !== HEART_OF_DARKNESS_MONSTER_CARD_ID
  )
    return rejectBattleCommand(state, `仅 Heart of Darkness 实体可执行 ${skillLabel}`);
  if (actor.life === undefined) return rejectBattleCommand(state, "Heart of Darkness 缺少 Life");
  return { battle, actor };
}

function selectHeartOfDarknessTarget(
  state: GameState,
  battle: BattleState,
  actor: BattleEntity,
  skillSlot: number,
  skillLabel: string,
): { readonly targetId: string } | ApplyResult {
  const card = battle.monsters?.find((entry) => entry.id === actor.monsterCardId);
  if (!card) return rejectBattleCommand(state, "Heart of Darkness 战斗目录缺失");
  const attack = readMonsterAttackView(card, skillSlot);
  if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
  const heroes: MonsterTargetHero[] = [];
  for (const hero of battle.entities.filter((entry) => entry.side === "hero" && !entry.dead)) {
    if (
      !battle.areas.some((area) => area.id === actor.areaId) ||
      !battle.areas.some((area) => area.id === hero.areaId)
    )
      return rejectBattleCommand(state, "角色区域不在已核实几何内");
    heroes.push({
      id: hero.id,
      areaId: hero.areaId,
      stance: hero.stance!,
      areaDistance: distance(battle.areas, actor.areaId, hero.areaId),
      wounds: hero.wounds,
      stress: hero.stress!,
      markStacks: hero.markStacks ?? 0,
      guard: hero.guard,
      dead: hero.dead,
    });
  }
  const picked = selectMonsterTarget(
    {
      verification: card.verification,
      skills: card.skills.map((skill) => ({ slot: skill.slot, target: monsterSkillTarget(skill) })),
    },
    skillSlot,
    heroes,
  );
  if (picked.status === "refused") return rejectBattleCommand(state, picked.reason);
  if (picked.status === "noFiniteTarget")
    return rejectBattleCommand(state, `${skillLabel}：无卡面目标优先级下的有限距离英雄`);
  return { targetId: picked.targetId };
}

function runHeartOfDarknessSkillAcc(
  state: GameState,
  actorId: string,
  skillSlot: number,
  skillLabel: string,
): ApplyResult {
  const resolved = resolveHeartOfDarknessActor(state, actorId, skillLabel);
  if ("events" in resolved) return resolved;
  const { battle, actor } = resolved;
  const card = battle.monsters?.find((entry) => entry.id === actor.monsterCardId);
  if (!card || actor.life !== card.life)
    return rejectBattleCommand(state, "Heart of Darkness Life 与规范化卡不一致");
  const targetPick = selectHeartOfDarknessTarget(state, battle, actor, skillSlot, skillLabel);
  if ("events" in targetPick) return targetPick;

  const prepared: GameState = {
    ...state,
    battle: {
      ...battle,
      monsterAction: {
        actorId: actor.id,
        skillSlot,
        targetId: targetPick.targetId,
        selectionRoll: null,
      },
    },
  };
  const played = playMonsterSkill(prepared, {
    type: "playMonsterSkill",
    actorId: actor.id,
    skillSlot,
    targetId: targetPick.targetId,
  });
  if (played.events.some((event) => event.type === "commandRefused")) return played;
  return {
    ...played,
    events: [
      {
        type: "dungeonUpdated",
        message: `Heart of Darkness · ${skillLabel}：选定目标 ${targetPick.targetId}`,
      },
      ...played.events,
    ],
  };
}

export function applyHeartOfDarknessKnowThis(state: GameState, actorId: string): ApplyResult {
  return runHeartOfDarknessSkillAcc(
    state,
    actorId,
    KNOW_THIS_SKILL_SLOT,
    HEART_OF_DARKNESS_ATTACKS[0].skill,
  );
}

export function applyHeartOfDarknessPuncture(state: GameState, actorId: string): ApplyResult {
  return runHeartOfDarknessSkillAcc(
    state,
    actorId,
    PUNCTURE_SKILL_SLOT,
    HEART_OF_DARKNESS_ATTACKS[1].skill,
  );
}

export function applyHeartOfDarknessDissolution(state: GameState, actorId: string): ApplyResult {
  return runHeartOfDarknessSkillAcc(
    state,
    actorId,
    DISSOLUTION_SKILL_SLOT,
    HEART_OF_DARKNESS_ATTACKS[2].skill,
  );
}

/** 使用已公开的落位骰选择下一招。 */
export function applyHeartOfDarknessImpendingDoomSkill(
  state: GameState,
  actorId: string,
): ApplyResult {
  const resolved = resolveHeartOfDarknessActor(state, actorId, "Impending Doom 选招");
  if ("events" in resolved) return resolved;
  const die = resolved.battle.impendingDoomDie;
  if (die === undefined)
    return rejectBattleCommand(
      state,
      "Impending Doom 尚无落位骰（须开战或上回合 Heart 行动后落骰）",
    );
  const slot = impendingDoomSkillSlotFromDie(die);
  const label = impendingDoomSkillLabelFromDie(die);
  if (slot === null || label === null)
    return rejectBattleCommand(
      state,
      `Impending Doom 落位骰面值非法：${String(die)}（须为整数 1–10）`,
    );
  const played = runHeartOfDarknessSkillAcc(state, actorId, slot, label);
  if (played.events.some((event) => event.type === "commandRefused")) return played;
  return {
    ...played,
    events: [
      {
        type: "dungeonUpdated",
        message: `Heart of Darkness · Impending Doom：d10=${die} → ${label}（slot ${slot}）`,
      },
      ...played.events,
    ],
  };
}

export type ApplyHeartOfDarknessKnowThisCommand = {
  readonly type: "applyHeartOfDarknessKnowThis";
  readonly actorId: string;
};

export type ApplyHeartOfDarknessPunctureCommand = {
  readonly type: "applyHeartOfDarknessPuncture";
  readonly actorId: string;
};

export type ApplyHeartOfDarknessDissolutionCommand = {
  readonly type: "applyHeartOfDarknessDissolution";
  readonly actorId: string;
};

export type ApplyHeartOfDarknessImpendingDoomSkillCommand = {
  readonly type: "applyHeartOfDarknessImpendingDoomSkill";
  readonly actorId: string;
};
