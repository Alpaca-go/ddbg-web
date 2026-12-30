import { ANCESTOR_SECOND_FORM_ATTACKS } from "../../../../../data/src/core/bosses/ancestor/ancestor";
import {
  distance,
  rejectBattleCommand,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { playMonsterSkill } from "../../../shared/battle/battle-skill-flow";
import { moveMonsterToRange } from "../../../shared/battle/battle-monster-movement";
import { readPrintedRange } from "../../heroes/hero-skill";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { selectMonsterTarget, type MonsterTargetHero } from "../../../shared/core/monster-target";
import { monsterSkillTarget, readMonsterAttackView } from "../../../shared/core/monster-skill";
import { ANCESTOR_2_MONSTER_CARD_ID } from "./ancestor2-swift-teleportation";
import { readFinalFormSequence } from "../final/final-form-sequence";

export const REFASHION_THEM_SKILL_SLOT = ANCESTOR_SECOND_FORM_ATTACKS[0].slot;
export const UNMAKE_THEM_ALL_SKILL_SLOT = ANCESTOR_SECOND_FORM_ATTACKS[1].slot;
export const EMBRACE_FUTILITY_SKILL_SLOT = ANCESTOR_SECOND_FORM_ATTACKS[2].slot;

function ancestor2Active(state: GameState): boolean {
  const sequence = readFinalFormSequence(state);
  return sequence?.current?.id === "ancestor2" && sequence.progress.status === "fighting";
}

function resolveAncestor2Actor(
  state: GameState,
  actorId: string,
  skillLabel: string,
): { readonly battle: BattleState; readonly actor: BattleEntity } | ApplyResult {
  const battle = state.battle;
  if (!battle?.encounter) return rejectBattleCommand(state, "尚未进入战斗回合");
  if (!ancestor2Active(state))
    return rejectBattleCommand(state, `${skillLabel} 仅适用于最终战 Ancestor 2 形态`);
  const turn = battle.encounter.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, `${skillLabel} 须于 Ancestor 2 怪物回合执行`);
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.monsterCardId !== ANCESTOR_2_MONSTER_CARD_ID
  )
    return rejectBattleCommand(state, `仅 Ancestor 2 实体可执行 ${skillLabel}`);
  if (actor.life === undefined) return rejectBattleCommand(state, "Ancestor 2 缺少 Life");
  return { battle, actor };
}

function selectAncestor2Target(
  state: GameState,
  battle: BattleState,
  actor: BattleEntity,
  skillSlot: number,
  skillLabel: string,
): { readonly targetId: string } | ApplyResult {
  const card = battle.monsters?.find((entry) => entry.id === actor.monsterCardId);
  if (!card) return rejectBattleCommand(state, "Ancestor 2 战斗目录缺失");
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

function runAncestor2SkillAcc(
  state: GameState,
  actorId: string,
  skillSlot: number,
  skillLabel: string,
): ApplyResult {
  const resolved = resolveAncestor2Actor(state, actorId, skillLabel);
  if ("events" in resolved) return resolved;
  const { battle, actor } = resolved;
  const card = battle.monsters?.find((entry) => entry.id === actor.monsterCardId);
  if (!card || actor.life !== card.life)
    return rejectBattleCommand(state, "Ancestor 2 Life 与规范化卡不一致");
  const targetPick = selectAncestor2Target(state, battle, actor, skillSlot, skillLabel);
  if ("events" in targetPick) return targetPick;

  const attack = readMonsterAttackView(card, skillSlot);
  if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
  const target = battle.entities.find((entry) => entry.id === targetPick.targetId);
  const actorArea = battle.areas.find((area) => area.id === actor.areaId);
  const targetArea = battle.areas.find((area) => area.id === target?.areaId);
  const range = readPrintedRange(attack.view);
  const steps = target ? distance(battle.areas, actor.areaId, target.areaId) : null;
  const heights = { low: 0, normal: 1, high: 2 };
  const lower =
    !!actorArea && !!targetArea && heights[actorArea.elevation] > heights[targetArea.elevation];
  const alreadyInRange =
    steps !== null &&
    ((range.kind === "exact" &&
      steps >= range.distance &&
      steps <= range.distance + Number(lower)) ||
      (range.kind === "interval" && steps >= range.min && steps <= range.max + Number(lower)));

  const prepared: GameState = {
    ...state,
    battle: {
      ...battle,
      monsterAction: {
        actorId: actor.id,
        skillSlot,
        targetId: targetPick.targetId,
        selectionRoll: null,
        ...(alreadyInRange ? { positioned: true as const } : {}),
      },
    },
  };
  let preEvents: ApplyResult["events"] = [
    {
      type: "dungeonUpdated",
      message: `Ancestor 2 · ${skillLabel}：选定目标 ${targetPick.targetId}`,
    },
  ];
  let readyState = prepared;
  if (!alreadyInRange) {
    const moved = moveMonsterToRange(prepared, { type: "moveMonsterToRange", actorId: actor.id });
    if (moved.events.some((event) => event.type === "commandRefused")) return moved;
    if (moved.pendingChoice || !moved.state.battle?.monsterAction?.positioned) {
      return {
        ...moved,
        events: [...preEvents, ...moved.events],
      };
    }
    preEvents = [...preEvents, ...moved.events];
    readyState = moved.state;
  }
  const played = playMonsterSkill(readyState, {
    type: "playMonsterSkill",
    actorId: actor.id,
    skillSlot,
    targetId: targetPick.targetId,
  });
  if (played.events.some((event) => event.type === "commandRefused")) return played;
  return {
    ...played,
    events: [...preEvents, ...played.events],
  };
}

export function applyAncestor2RefashionThem(state: GameState, actorId: string): ApplyResult {
  return runAncestor2SkillAcc(
    state,
    actorId,
    REFASHION_THEM_SKILL_SLOT,
    ANCESTOR_SECOND_FORM_ATTACKS[0].skill,
  );
}

export function applyAncestor2UnmakeThemAll(state: GameState, actorId: string): ApplyResult {
  return runAncestor2SkillAcc(
    state,
    actorId,
    UNMAKE_THEM_ALL_SKILL_SLOT,
    ANCESTOR_SECOND_FORM_ATTACKS[1].skill,
  );
}

export function applyAncestor2EmbraceFutility(state: GameState, actorId: string): ApplyResult {
  return runAncestor2SkillAcc(
    state,
    actorId,
    EMBRACE_FUTILITY_SKILL_SLOT,
    ANCESTOR_SECOND_FORM_ATTACKS[2].skill,
  );
}

export type ApplyAncestor2RefashionThemCommand = {
  readonly type: "applyAncestor2RefashionThem";
  readonly actorId: string;
};

export type ApplyAncestor2UnmakeThemAllCommand = {
  readonly type: "applyAncestor2UnmakeThemAll";
  readonly actorId: string;
};

export type ApplyAncestor2EmbraceFutilityCommand = {
  readonly type: "applyAncestor2EmbraceFutility";
  readonly actorId: string;
};
