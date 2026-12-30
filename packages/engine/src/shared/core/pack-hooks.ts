import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import type { SkillHealthEffect } from "../../core/heroes/hero-skill";
import type { BattleEntity } from "../battle/battle";
import type { ApplyResult, GameState } from "./command";
import { compareCodeUnits } from "./stable-json";

export type AreaEntryDecision =
  { readonly allowed: true } | { readonly allowed: false; readonly reason: string };

/**
 * 扩展包向 `shared/` 战斗与移动流程注入规则的统一钩子协议。
 * 本模块位于 `shared/core/`，禁止直接 import `weald/`、`cove/`、`warrens/`。
 */
export type BattlePackHooks = {
  readonly packId: ContentPackId;
  readonly monsterMovementGoal?: (state: GameState, actorId: string) => string | undefined;
  /** 同一批召唤只结算一次威胁。由扩展按战役和当前威胁决定是否触发。 */
  readonly afterMonsterSummon?: (result: ApplyResult, cardIds: readonly string[]) => ApplyResult;
  readonly trackWounds?: (before: GameState, result: ApplyResult) => ApplyResult;
  /** 修正英雄有效移动速度（如 Cove Running Water / Sea Waters）。 */
  readonly modifyHeroSpeed?: (state: GameState, entity: BattleEntity, speed: number) => number;
  /** 修正怪物有效移动速度（如 Cove Running Water）。 */
  readonly modifyMonsterSpeed?: (state: GameState, entity: BattleEntity, speed: number) => number;
  /** 是否允许角色进入指定区域（如 Weald Shrieker Nest 仅限 Shrieker 进入）。 */
  readonly allowsAreaEntry?: (
    entities: readonly BattleEntity[],
    actor: BattleEntity,
    destination: string,
  ) => AreaEntryDecision;
  /** 怪物移动禁入或禁止离开某区域判定（如 Cove Circle of Protection）。 */
  readonly refusesMonsterMoveEntry?: (
    state: GameState,
    monsterId: string,
    toAreaId: string,
  ) => string | null;
  /** 允许怪物以友方怪物为定位目标（如 Weald Pounder Matchman）。 */
  readonly isMonsterAlliedTargetAction?: (state: GameState, actorId: string) => boolean;
  /** 怪物完成定位后的额外状态同步（如 Cove Circle of Protection）。 */
  readonly afterMonsterPositioned?: (state: GameState) => GameState;
  /** 连锁挤占中豁免自身位移免疫检查的怪物卡 ID（如 Cove Shambler）。 */
  readonly selfShuffleExemptionCardId?: (state: GameState) => string | undefined;
  /** 位移落点后的额外区域伤害或状态触发（如 Cove Sharp Stones）。 */
  readonly afterEntityShuffled?: (
    state: GameState,
    entityId: string,
    path: readonly string[],
  ) => ApplyResult | null;
  /** 英雄进入或经过区域后的效果，按已结算路径顺序处理。 */
  readonly afterHeroEnteredAreas?: (
    result: ApplyResult,
    heroId: string,
    path: readonly string[],
  ) => ApplyResult;
  /** 怪物技能生命效果结算前调整伤害量（如 Warrens Infected Weaponry +3）。 */
  readonly adjustMonsterSkillHealthEffects?: (
    state: GameState,
    actorId: string,
    healthEffects: readonly SkillHealthEffect[],
  ) => readonly SkillHealthEffect[];
  /** 怪物技能记账后的扩展触发（如 Cove Shambler / Siren / Drowned Crew）。 */
  readonly afterMonsterSkillRecorded?: (
    before: GameState,
    result: ApplyResult,
    actorId: string,
    skillSlot: number,
    targetMode: "single" | "multiple",
  ) => ApplyResult;
};

const battlePackHookMap = new Map<ContentPackId, BattlePackHooks>();

export function registerBattlePackHooks(hooks: BattlePackHooks): void {
  battlePackHookMap.set(hooks.packId, hooks);
}

export function listRegisteredBattlePackHooks(): readonly BattlePackHooks[] {
  return [...battlePackHookMap.values()].sort((a, b) => compareCodeUnits(a.packId, b.packId));
}

export function readPackMonsterMovementGoal(state: GameState, actorId: string) {
  for (const hooks of listRegisteredBattlePackHooks()) {
    const goal = hooks.monsterMovementGoal?.(state, actorId);
    if (goal !== undefined) return goal;
  }
  return undefined;
}

export function runPackAfterMonsterSummon(result: ApplyResult, cardIds: readonly string[]) {
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (!hooks.afterMonsterSummon) continue;
    result = hooks.afterMonsterSummon(result, cardIds);
    if (result.pendingChoice || result.events.some((event) => event.type === "commandRefused"))
      break;
  }
  return result;
}

export function trackPackWounds(before: GameState, result: ApplyResult): ApplyResult {
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.trackWounds) result = hooks.trackWounds(before, result);
  }
  return result;
}

export function applyPackHeroSpeedModifiers(
  state: GameState,
  entity: BattleEntity,
  baseSpeed: number,
): number {
  let speed = baseSpeed;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.modifyHeroSpeed) speed = hooks.modifyHeroSpeed(state, entity, speed);
  }
  return speed;
}

export function applyPackMonsterSpeedModifiers(
  state: GameState,
  entity: BattleEntity,
  baseSpeed: number,
): number {
  let speed = baseSpeed;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.modifyMonsterSpeed) speed = hooks.modifyMonsterSpeed(state, entity, speed);
  }
  return speed;
}

export function checkPackAreaEntryAllowed(
  entities: readonly BattleEntity[],
  actor: BattleEntity,
  destination: string,
): AreaEntryDecision {
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (!hooks.allowsAreaEntry) continue;
    const decision = hooks.allowsAreaEntry(entities, actor, destination);
    if (!decision.allowed) return decision;
  }
  return { allowed: true };
}

export function checkPackMonsterMoveRefusal(
  state: GameState,
  monsterId: string,
  toAreaId: string,
): string | null {
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (!hooks.refusesMonsterMoveEntry) continue;
    const reason = hooks.refusesMonsterMoveEntry(state, monsterId, toAreaId);
    if (reason) return reason;
  }
  return null;
}

export function isPackMonsterAlliedTargetAction(state: GameState, actorId: string): boolean {
  return listRegisteredBattlePackHooks().some(
    (hooks) => hooks.isMonsterAlliedTargetAction?.(state, actorId) === true,
  );
}

export function runPackAfterMonsterPositioned(state: GameState): GameState {
  let next = state;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.afterMonsterPositioned) next = hooks.afterMonsterPositioned(next);
  }
  return next;
}

export function readPackSelfShuffleExemptionCardIds(state: GameState): readonly string[] {
  const ids: string[] = [];
  for (const hooks of listRegisteredBattlePackHooks()) {
    const id = hooks.selfShuffleExemptionCardId?.(state);
    if (id !== undefined) ids.push(id);
  }
  return ids;
}

export function applyPackMonsterSkillHealthEffects(
  state: GameState,
  actorId: string,
  healthEffects: readonly SkillHealthEffect[],
): readonly SkillHealthEffect[] {
  let effects = healthEffects;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.adjustMonsterSkillHealthEffects) {
      effects = hooks.adjustMonsterSkillHealthEffects(state, actorId, effects);
    }
  }
  return effects;
}

export function runPackAfterEntityShuffled(
  state: GameState,
  entityId: string,
  path: readonly string[],
): {
  readonly state: GameState;
  readonly events: readonly ApplyResult["events"][number][];
  readonly refused?: ApplyResult;
} {
  let current = state;
  const events: ApplyResult["events"][number][] = [];
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (!hooks.afterEntityShuffled) continue;
    const triggered = hooks.afterEntityShuffled(current, entityId, path);
    if (!triggered) continue;
    if (triggered.events.some((event) => event.type === "commandRefused")) {
      return { state: current, events, refused: triggered };
    }
    current = triggered.state;
    events.push(...triggered.events);
  }
  return { state: current, events };
}

export function runPackAfterMonsterSkillRecorded(
  before: GameState,
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
  targetMode: "single" | "multiple",
): ApplyResult {
  let current = result;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (hooks.afterMonsterSkillRecorded) {
      current = hooks.afterMonsterSkillRecorded(before, current, actorId, skillSlot, targetMode);
    }
  }
  return current;
}

export function runPackAfterHeroEnteredAreas(
  result: ApplyResult,
  heroId: string,
  path: readonly string[],
): ApplyResult {
  let current = result;
  for (const hooks of listRegisteredBattlePackHooks()) {
    if (!hooks.afterHeroEnteredAreas) continue;
    current = hooks.afterHeroEnteredAreas(current, heroId, path);
    if (current.events.some((event) => event.type === "commandRefused")) return current;
  }
  return current;
}
