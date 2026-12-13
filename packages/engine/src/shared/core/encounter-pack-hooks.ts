import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import type { SkillTargetSide } from "../../core/heroes/hero-skill";
import type { BattleEntity, BattleState } from "../battle/battle";
import type {
  ApplyResult,
  GameEvent,
  GameState,
  HeroSkillEmptyAreaResolvedEvent,
  HeroSkillResolvedEvent,
  MonsterSkillResolvedEvent,
} from "./command";
import { compareCodeUnits } from "./stable-json";

export type EncounterBattleStartFlags = {
  readonly coveShanties?: BattleState["coveShanties"];
  readonly wealdUnprepared?: true;
  readonly wealdPrecious?: true;
  readonly wealdAbyssalPuff?: true;
  readonly wealdOurs?: true;
  readonly wealdClearingHeroes?: true;
  readonly wealdClearingMonsters?: true;
  readonly wealdWhisperingWoods?: true;
};

export type EncounterPackHooks = {
  readonly packId: ContentPackId;
  /** 是否不参与先攻抽牌与行动检查（如 Weald Necrotic Fungus / Shrieker Nest）。 */
  readonly hasNoInitiative?: (state: GameState | undefined, entity: BattleEntity) => boolean;
  /** 是否不占怪物姿态轨也不参与阵亡补位（如 Weald Necrotic Fungus）。 */
  readonly excludedFromStanceTrack?: (entity: BattleEntity) => boolean;
  /** 是否不计入“存活战斗怪物”胜负判定（如 Weald Necrotic Fungus）。 */
  readonly excludedFromCombatVictory?: (entity: BattleEntity) => boolean;
  /** 是否在常规怪物清光时阻断立即判胜（如 Weald Burning Oak）。 */
  readonly preventsVictoryOnAllMonstersDefeated?: (state: GameState) => boolean;
  readonly objectiveVictoryMessage?: (state: GameState) => string | undefined;
  readonly afterMonsterAttackWounds?: (
    result: ApplyResult,
    resolved: MonsterSkillResolvedEvent,
  ) => ApplyResult;

  /** 回合初构造先攻牌堆时追加阵营牌。 */
  readonly expandInitiativeDeckSides?: (
    deck: SkillTargetSide[],
    battle: BattleState,
    state: GameState,
  ) => SkillTargetSide[];
  /** 第 1 轮洗牌前抽取先攻相关 d10（如 Patrol the Woods）。 */
  readonly rollRoundOneInitiativePreShuffle?: (
    state: GameState,
    seed: number,
    cursor: number,
  ) => { readonly roll: number; readonly cursor: number } | undefined;
  /** 第 1 轮洗牌后调整先攻顺序（如 Patrol the Woods）。 */
  readonly adjustRoundOneInitiativePostShuffle?: (
    state: GameState,
    deck: SkillTargetSide[],
    roll: number,
  ) => SkillTargetSide[];
  /** 新一轮开始时清理上轮每回合动作计数与临时状态。 */
  readonly clearRoundTracking?: (battle: BattleState, state?: GameState) => BattleState;

  /** 开战：Boss 威胁与开战特效前的房间/任务预设（Weald clearing/ours/puff/precious/unprepared）。 */
  readonly prepareBattleStartPreBoss?: (
    state: GameState,
    command: EncounterBattleStartFlags,
  ) => ApplyResult;
  /** 开战：紧接 Fanatic Pyre 之后（Warrens Flesh One Body / Swine Prince Wilbur）。 */
  readonly afterPyreBattleStart?: (state: GameState) => ApplyResult;
  /** 开战：紧接 Necromancer II Army 之后（Weald Hag Cauldron / Cove Shambler）。 */
  readonly afterArmyBattleStart?: (state: GameState) => ApplyResult;
  /** 开战：紧接 Heart of Darkness Impending Doom 之后（Cove 房间开战效果）。 */
  readonly afterImpendingDoomBattleStart?: (state: GameState) => ApplyResult;
  /** 开战：第 1 轮先攻牌堆已洗好、写入 encounter.deck 之后（Warrens Sneak Attack! 等）。 */
  readonly afterFirstRoundDeckDealt?: (state: GameState) => ApplyResult;
  /** 开战：紧接战利品布置之后（Cove Drowned Crew Shanties）。 */
  readonly afterLootBattleStart?: (
    state: GameState,
    battle: BattleState,
    command: EncounterBattleStartFlags,
  ) => ApplyResult;

  /** 回合开始状态结算后的效果（如 Cove Deep Pool、Warrens Rotten Food Store）。 */
  readonly onTurnStartAfterStatus?: (result: ApplyResult, actorId: string) => ApplyResult | null;
  /** 回合开始状态收尾前触发拦截（如 Weald Hag 释放锅内英雄）。 */
  readonly beforeFinishTurnStart?: (
    result: ApplyResult,
    context: {
      readonly actorId: string;
      readonly dead: boolean;
      readonly stunned: boolean;
      readonly casualtyIds: readonly string[];
    },
  ) => ApplyResult | null;
  /** 怪物回合开始是否自动跳过行动并结束回合（如 Weald 空锅）。 */
  readonly monsterSkipsAction?: (state: GameState, actorId: string) => string | null;

  /** 结束回合最前处理（如 Weald Hag 技能收尾）。 */
  readonly beforeFinishTurn?: (state: GameState, actorId: string) => GameState;
  /** 结束回合拒绝检查（如 Weald 0 容量格停靠拒绝）。 */
  readonly rejectFinishTurn?: (state: GameState, actorId: string) => ApplyResult | null;
  /** 结束回合早期处理（如 Cove 房间回合末效果）。 */
  readonly onFinishTurnEarly?: (
    state: GameState,
    actorId: string,
    events: readonly GameEvent[],
    warrensAuraResolved: boolean,
  ) => { readonly stop: boolean; readonly result: ApplyResult };
  /** 区域回合末治疗后的状态同步（如 Cove Echo）。 */
  readonly afterEndTurnAreaHeal?: (
    state: GameState,
    beforeEntities: readonly BattleEntity[],
  ) => GameState;
  /** 结束回合中段处理（紧接 Spiked Pit 之后、Evil Eye 之前，如 Weald Poisonous Roots）。 */
  readonly onFinishTurnMid?: (
    state: GameState,
    actorId: string,
    events: readonly GameEvent[],
  ) => ApplyResult | null;
  /** 结束回合后段处理（紧接 Eldritch Power 之后，如 Weald Clearing / Precious）。 */
  readonly onFinishTurnLate?: (
    state: GameState,
    actorId: string,
    events: readonly GameEvent[],
  ) => ApplyResult | null;
  /** 累加本轮动作计数（Hag / Shrieker / Elder Giant / Siren / Drowned Crew）。 */
  readonly recordTurnActionCount?: (state: GameState, actor: BattleEntity) => GameState;
  /** 判断角色本轮动作配额是否已满、可写入 actedIds。 */
  readonly actionQuotaReached?: (state: GameState, actor: BattleEntity) => boolean;

  /** 轮末效果（紧接 Invocation 之后，按 Weald → Cove 顺序）。 */
  readonly onRoundEnd?: (result: ApplyResult) => ApplyResult;

  /** 阵亡移除前记账与死亡触发（如 Virago 击杀、Infected 死亡）。 */
  readonly beforeRemoveCasualties?: (result: ApplyResult, ids: readonly string[]) => ApplyResult;
  /** 阵亡移除前清理随从/关联实体（Hag 空锅、Pounder 强盗、Shrieker 巢穴）。 */
  readonly clearCompanionCasualties?: (
    result: ApplyResult,
    ids: readonly string[],
  ) => { readonly result: ApplyResult; readonly ids: readonly string[] };
  /** 英雄技能压力结算后（Weald Hag 释放拦截、Cove Unclean Waters 击杀）。 */
  readonly afterHeroSkillPressure?: (
    result: ApplyResult,
    resolved: HeroSkillResolvedEvent | HeroSkillEmptyAreaResolvedEvent,
    casualtyIds: readonly string[],
  ) => { readonly intercept?: ApplyResult; readonly result: ApplyResult };
  /** 怪物技能条件结算前（Weald 怪物召唤续接）。 */
  readonly beforeMonsterSkillConditions?: (
    result: ApplyResult,
    resolved: MonsterSkillResolvedEvent,
    casualtyIds: readonly string[],
  ) => ApplyResult | null;
  /** 怪物技能移除伤亡前（Weald Hag 释放拦截）。 */
  readonly beforeMonsterSkillCasualties?: (
    result: ApplyResult,
    resolved: MonsterSkillResolvedEvent,
    casualtyIds: readonly string[],
  ) => ApplyResult | null;
  /** 怪物技能移除伤亡后（Weald Hag Into the Pot / Cauldron Full）。 */
  readonly afterMonsterSkillCasualties?: (
    result: ApplyResult,
    resolved: MonsterSkillResolvedEvent,
  ) => { readonly intercept?: ApplyResult; readonly result: ApplyResult };
  /** 怪物技能完整结束回合前（Cove Shambler 触手连携）。 */
  readonly afterMonsterSkillTurn?: (
    result: ApplyResult,
    actorId: string,
    skillSlot: number,
  ) => ApplyResult;
};

/** 确定性执行顺序：保持与历史核心流程完全一致（weald → cove → warrens → 其余按码位序）。 */
const PACK_ORDER: readonly ContentPackId[] = ["weald", "cove", "warrens"];

const encounterPackHookMap = new Map<ContentPackId, EncounterPackHooks>();

export function registerEncounterPackHooks(hooks: EncounterPackHooks): void {
  encounterPackHookMap.set(hooks.packId, hooks);
}

export function listRegisteredEncounterPackHooks(): readonly EncounterPackHooks[] {
  return [...encounterPackHookMap.values()].sort((a, b) => {
    const ai = PACK_ORDER.indexOf(a.packId);
    const bi = PACK_ORDER.indexOf(b.packId);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return compareCodeUnits(a.packId, b.packId);
  });
}

export function readPackObjectiveVictoryMessage(state: GameState) {
  for (const hooks of listRegisteredEncounterPackHooks()) {
    const message = hooks.objectiveVictoryMessage?.(state);
    if (message !== undefined) return message;
  }
  return undefined;
}

export function runPackAfterMonsterAttackWounds(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  for (const hooks of listRegisteredEncounterPackHooks()) {
    if (!hooks.afterMonsterAttackWounds) continue;
    result = hooks.afterMonsterAttackWounds(result, resolved);
    if (result.events.some((event) => event.type === "commandRefused")) break;
  }
  return result;
}

export function packEntityHasNoInitiative(
  state: GameState | undefined,
  entity: BattleEntity,
): boolean {
  return listRegisteredEncounterPackHooks().some(
    (h) => h.hasNoInitiative?.(state, entity) === true,
  );
}

export function packEntityExcludedFromStanceTrack(entity: BattleEntity): boolean {
  return listRegisteredEncounterPackHooks().some(
    (h) => h.excludedFromStanceTrack?.(entity) === true,
  );
}

export function packIsLivingCombatMonster(entity: BattleEntity): boolean {
  if (entity.side !== "monster" || entity.dead) return false;
  return !listRegisteredEncounterPackHooks().some(
    (h) => h.excludedFromCombatVictory?.(entity) === true,
  );
}

export function packPreventsVictoryOnAllMonstersDefeated(state: GameState): boolean {
  return listRegisteredEncounterPackHooks().some(
    (h) => h.preventsVictoryOnAllMonstersDefeated?.(state) === true,
  );
}

export function runPackExpandInitiativeDeckSides(
  deck: SkillTargetSide[],
  battle: BattleState,
  state: GameState,
): SkillTargetSide[] {
  let next = deck;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.expandInitiativeDeckSides) next = h.expandInitiativeDeckSides(next, battle, state);
  }
  return next;
}

export function runPackRoundOneInitiativePreShuffle(
  state: GameState,
  seed: number,
  cursor: number,
): { readonly roll: number; readonly cursor: number; readonly packId: ContentPackId } | undefined {
  for (const h of listRegisteredEncounterPackHooks()) {
    const rolled = h.rollRoundOneInitiativePreShuffle?.(state, seed, cursor);
    if (rolled) return { ...rolled, packId: h.packId };
  }
  return undefined;
}

export function runPackRoundOneInitiativePostShuffle(
  state: GameState,
  deck: SkillTargetSide[],
  packId: ContentPackId,
  roll: number,
): SkillTargetSide[] {
  const hook = encounterPackHookMap.get(packId);
  return hook?.adjustRoundOneInitiativePostShuffle
    ? hook.adjustRoundOneInitiativePostShuffle(state, deck, roll)
    : deck;
}

export function runPackClearRoundTracking(battle: BattleState, state?: GameState): BattleState {
  let next = battle;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.clearRoundTracking) next = h.clearRoundTracking(next, state);
  }
  return next;
}

export function runPackBattleStartStage(
  stage: "preBoss" | "afterPyre" | "afterArmy" | "afterImpendingDoom",
  state: GameState,
  command?: EncounterBattleStartFlags,
): ApplyResult {
  let current = state;
  const events: GameEvent[] = [];
  for (const h of listRegisteredEncounterPackHooks()) {
    const res =
      stage === "preBoss"
        ? h.prepareBattleStartPreBoss?.(current, command ?? {})
        : stage === "afterPyre"
          ? h.afterPyreBattleStart?.(current)
          : stage === "afterArmy"
            ? h.afterArmyBattleStart?.(current)
            : h.afterImpendingDoomBattleStart?.(current);
    if (!res) continue;
    events.push(...res.events);
    if (res.events.some((e) => e.type === "commandRefused")) {
      return { state, events };
    }
    current = res.state;
  }
  return { state: current, events };
}

export function runPackBattleStartAfterLoot(
  state: GameState,
  battle: BattleState,
  command: EncounterBattleStartFlags,
): ApplyResult {
  let current: GameState = { ...state, battle };
  const events: GameEvent[] = [];
  for (const h of listRegisteredEncounterPackHooks()) {
    const res = h.afterLootBattleStart?.(current, current.battle!, command);
    if (!res) continue;
    events.push(...res.events);
    if (res.events.some((e) => e.type === "commandRefused")) {
      return { state: current, events };
    }
    current = res.state;
  }
  return { state: current, events };
}

export function runPackAfterFirstRoundDeckDealt(state: GameState): ApplyResult {
  let current = state;
  const events: GameEvent[] = [];
  for (const h of listRegisteredEncounterPackHooks()) {
    const res = h.afterFirstRoundDeckDealt?.(current);
    if (!res) continue;
    events.push(...res.events);
    if (res.events.some((e) => e.type === "commandRefused")) {
      return { state: current, events };
    }
    current = res.state;
  }
  return { state: current, events };
}

export function runPackTurnStartAfterStatus(result: ApplyResult, actorId: string): ApplyResult {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    const next = h.onTurnStartAfterStatus?.(current, actorId);
    if (next) current = next;
  }
  return current;
}

export function runPackBeforeFinishTurnStart(
  result: ApplyResult,
  context: {
    readonly actorId: string;
    readonly dead: boolean;
    readonly stunned: boolean;
    readonly casualtyIds: readonly string[];
  },
): ApplyResult | null {
  for (const h of listRegisteredEncounterPackHooks()) {
    const intercept = h.beforeFinishTurnStart?.(result, context);
    if (intercept) return intercept;
  }
  return null;
}

export function readPackMonsterSkipActionMessage(state: GameState, actorId: string): string | null {
  for (const h of listRegisteredEncounterPackHooks()) {
    const msg = h.monsterSkipsAction?.(state, actorId);
    if (msg) return msg;
  }
  return null;
}

export function runPackBeforeFinishTurn(state: GameState, actorId: string): GameState {
  let current = state;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.beforeFinishTurn) current = h.beforeFinishTurn(current, actorId);
  }
  return current;
}

export function runPackRejectFinishTurn(state: GameState, actorId: string): ApplyResult | null {
  for (const h of listRegisteredEncounterPackHooks()) {
    const refused = h.rejectFinishTurn?.(state, actorId);
    if (refused) return refused;
  }
  return null;
}

export function runPackFinishTurnEarly(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  warrensAuraResolved = false,
): { readonly stop: boolean; readonly result: ApplyResult } {
  let currentState = state;
  let currentEvents = events;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (!h.onFinishTurnEarly) continue;
    const step = h.onFinishTurnEarly(currentState, actorId, currentEvents, warrensAuraResolved);
    if (step.stop) return step;
    currentState = step.result.state;
    currentEvents = step.result.events;
  }
  return { stop: false, result: { state: currentState, events: currentEvents } };
}

export function runPackAfterEndTurnAreaHeal(
  state: GameState,
  beforeEntities: readonly BattleEntity[],
): GameState {
  let current = state;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.afterEndTurnAreaHeal) current = h.afterEndTurnAreaHeal(current, beforeEntities);
  }
  return current;
}

export function runPackFinishTurnStep(
  phase: "mid" | "late",
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): { readonly stop: boolean; readonly result: ApplyResult } {
  let currentState = state;
  let currentEvents = events;
  for (const h of listRegisteredEncounterPackHooks()) {
    const res =
      phase === "mid"
        ? h.onFinishTurnMid?.(currentState, actorId, currentEvents)
        : h.onFinishTurnLate?.(currentState, actorId, currentEvents);
    if (!res) continue;
    if (
      res.events.some((e) => e.type === "commandRefused") ||
      (phase === "mid" && ["halted", "finished"].includes(res.state.battle!.encounter!.turn.type))
    ) {
      return { stop: true, result: res };
    }
    currentState = res.state;
    currentEvents = res.events;
  }
  return { stop: false, result: { state: currentState, events: currentEvents } };
}

export function runPackRecordTurnActionCount(state: GameState, actor: BattleEntity): GameState {
  let current = state;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.recordTurnActionCount) current = h.recordTurnActionCount(current, actor);
  }
  return current;
}

export function packActionQuotaReached(state: GameState, actor: BattleEntity): boolean {
  return listRegisteredEncounterPackHooks().every(
    (h) => !h.actionQuotaReached || h.actionQuotaReached(state, actor),
  );
}

export function runPackRoundEnd(result: ApplyResult): ApplyResult {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.onRoundEnd) current = h.onRoundEnd(current);
  }
  return current;
}

export function runPackBeforeRemoveCasualties(
  result: ApplyResult,
  ids: readonly string[],
): ApplyResult {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (!h.beforeRemoveCasualties) continue;
    current = h.beforeRemoveCasualties(current, ids);
    if (current.events.some((e) => e.type === "commandRefused")) return current;
  }
  return current;
}

export function runPackClearCompanionCasualties(
  result: ApplyResult,
  ids: readonly string[],
): { readonly result: ApplyResult; readonly ids: readonly string[] } {
  let current = result;
  let currentIds = ids;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (!h.clearCompanionCasualties) continue;
    const next = h.clearCompanionCasualties(current, currentIds);
    current = next.result;
    currentIds = next.ids;
  }
  return { result: current, ids: currentIds };
}

export function runPackAfterHeroSkillPressure(
  result: ApplyResult,
  resolved: HeroSkillResolvedEvent | HeroSkillEmptyAreaResolvedEvent,
  casualtyIds: readonly string[],
): { readonly intercept?: ApplyResult; readonly result: ApplyResult } {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (!h.afterHeroSkillPressure) continue;
    const next = h.afterHeroSkillPressure(current, resolved, casualtyIds);
    if (next.intercept) return { intercept: next.intercept, result: current };
    current = next.result;
    if (current.events.some((e) => e.type === "commandRefused")) {
      return { intercept: current, result: current };
    }
  }
  return { result: current };
}

export function runPackBeforeMonsterSkillConditions(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
): ApplyResult | null {
  for (const h of listRegisteredEncounterPackHooks()) {
    const intercept = h.beforeMonsterSkillConditions?.(result, resolved, casualtyIds);
    if (intercept) return intercept;
  }
  return null;
}

export function runPackBeforeMonsterSkillCasualties(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
): ApplyResult | null {
  for (const h of listRegisteredEncounterPackHooks()) {
    const intercept = h.beforeMonsterSkillCasualties?.(result, resolved, casualtyIds);
    if (intercept) return intercept;
  }
  return null;
}

export function runPackAfterMonsterSkillCasualties(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): { readonly intercept?: ApplyResult; readonly result: ApplyResult } {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (!h.afterMonsterSkillCasualties) continue;
    const next = h.afterMonsterSkillCasualties(current, resolved);
    if (next.intercept) return { intercept: next.intercept, result: current };
    current = next.result;
  }
  return { result: current };
}

export function runPackAfterMonsterSkillTurn(
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
): ApplyResult {
  let current = result;
  for (const h of listRegisteredEncounterPackHooks()) {
    if (h.afterMonsterSkillTurn) {
      current = h.afterMonsterSkillTurn(current, actorId, skillSlot);
    }
  }
  return current;
}
