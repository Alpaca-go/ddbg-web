import type { SkillFlow } from "./battle-skill-flow";
import { rejectBattleCommand } from "./reject-battle-command";
import { beginDamageStoneWindow, damageStoneHealthEffects } from "./battle-damage-stone";
import {
  heroSkillUsesSelfTarget,
  needsHeroSkillShuffleChoice,
  needsHeroSkillShufflePushDistance,
  resolveHeroSkill,
  resolveHeroSkillEffects,
  skillIgnoresGuard,
} from "../../core/heroes/hero-skill";
import type { SkillCombatState } from "../../core/heroes/hero-skill";
import { encounterSkillProblem, newlyDefeatedIds } from "../dungeon/encounter-state";
import { nextBattleRoll } from "./battle-roll";
import { recordEncounterSkill } from "../dungeon/encounter";
import type {
  ApplyResult,
  GameState,
  HeroSkillResolvedEvent,
  PendingChoice,
} from "../core/command";
import { healingForbidden, healingForbiddenMessage } from "./battle-healing";
import { coveSeaWatersAccuracyPenalty } from "../../cove/rooms/room-speed";
import { applyCoveEchoEntityDelta } from "../../cove/rooms/cove-09-temple-of-the-deep-one-battle";
import { applySkillHealth, attackEvent } from "./battle-health";
import { applyBattleSkillStatuses } from "./battle-skill-status";
import { finishHeroSkillStatuses } from "./battle-hero-light";
import { cancelSkillAfterRoll } from "./battle-skill-cancellation";
import {
  chainSwinePrinceIEnragedDestructionAfterHeroSkill,
  usesSwinePrinceRoomSetup,
  withFleshOneBodyPoolState,
} from "../../warrens/bosses/encounter";
import { chainGestatingHeartIchorAfterHeroSkill } from "../../core/bosses/final/gestating-heart-ichor";
import { withAncestor1ReflectionsGuardEntities } from "../../core/bosses/ancestor/ancestor1-reflections-guard";
import { absoluteNothingnessTargetRefusal } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { beginSkillOwnEffects, afterHeroOwnCombat } from "./battle-own-effects";
import type { SkillPrefix } from "./battle-own-effects";
import { beforeTargetShuffle } from "./battle-target-pressure";
import { beginHeroTrinketWindow } from "./battle-trinket-ability";
import type { HeroTrinketAttack } from "./battle-trinket-ability";
import { distance, writeResolution, skillTargetView, type PlayHeroSkillCommand } from "./battle";

export function resolveHeroSkillAction(
  flow: SkillFlow,
  state: GameState,
  command: PlayHeroSkillCommand,
  resume?: SkillPrefix,
  trinketAttack?: HeroTrinketAttack,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  const battle = resume?.original ?? state.battle;
  if (!battle) return rejectBattleCommand(state, "尚未创建战斗沙盒");
  const turnProblem = encounterSkillProblem(battle, command.actorId, command.skillId);
  if (turnProblem) return rejectBattleCommand(state, turnProblem);
  const actor = battle.entities.find((entity) => entity.id === command.actorId);
  const target = battle.entities.find((entity) => entity.id === command.targetId);
  const skill = battle.skills.find((card) => card.id === command.skillId);
  if (!actor || actor.side !== "hero" || actor.dead || !target || target.dead || !skill) {
    return rejectBattleCommand(state, "使用者、目标或技能不存在 / 不可用");
  }
  const untargetable = absoluteNothingnessTargetRefusal(target);
  if (untargetable) return rejectBattleCommand(state, untargetable);
  if (!actor.skillIds.includes(skill.id) || (skill.hero !== null && actor.hero !== skill.hero)) {
    return rejectBattleCommand(state, "使用者没有装备这张英雄技能");
  }
  const areaDistance = distance(battle.areas, actor.areaId, target.areaId);
  const actorArea = battle.areas.find((area) => area.id === actor.areaId);
  const targetArea = battle.areas.find((area) => area.id === target.areaId);
  if (areaDistance === null || !actorArea || !targetArea) {
    return rejectBattleCommand(state, "区域不存在或目标区域不可达");
  }
  const elevations = { low: 0, normal: 1, high: 2 };
  const nearby = (areaId: string) =>
    battle.entities
      .filter(
        (entity) =>
          entity.side === "hero" &&
          !entity.dead &&
          entity.areaId === areaId &&
          entity.id !== actor.id &&
          entity.id !== target.id,
      )
      .map((entity) => ({ ...entity, stress: entity.stress! }));
  const sameArea = actor.areaId === target.areaId;
  const context: SkillCombatState = {
    allies: battle.entities
      .filter((e) => e.side === "hero" && !e.dead && e.id !== actor.id)
      .map((e) => ({ ...e, stress: e.stress! })),
    ...(battle.trinketRuntime ? { trinketHealingMetadata: true as const } : {}),
    ...((resume?.trinketAttack ?? trinketAttack)
      ? { trinketModifiers: (resume?.trinketAttack ?? trinketAttack)!.modifiers }
      : {}),
    ...{
      standingAccuracyPenalty:
        (actorArea.toxicVapors ? -3 : 0) + coveSeaWatersAccuracyPenalty(state, actor),
    },
    actor: actor.hero === "ABOMINATION" && !actor.form ? { ...actor, form: "human" } : actor,
    target: skillTargetView(target, battle),
    light: battle.light,
    targetAreaLower: elevations[actorArea.elevation] > elevations[targetArea.elevation],
    targetInActorArea: target.side === "hero" && target.id !== actor.id && sameArea,
    heroesBesideActor: nearby(actor.areaId),
    untargetedHeroesBesideTarget: sameArea ? [] : nearby(target.areaId),
    guardedEnemyOmitted: skillIgnoresGuard(skill)
      ? false
      : !target.guard &&
        battle.entities.some((entity) => entity.side === "monster" && !entity.dead && entity.guard),
    ...(command.face ? { face: command.face } : {}),
    ...(command.shuffleChoice ? { shuffleChoice: command.shuffleChoice } : {}),
    ...(command.shufflePushDistance !== undefined
      ? { shufflePushDistance: command.shufflePushDistance }
      : {}),
  };
  // 无 Acc 的自身效果不选目标区域；只有纯函数确认可直接结算才走此路径。
  const ownProbe = actor.id === target.id ? resolveHeroSkill(skill, context, 1) : null;
  const ownEffect = ownProbe?.outcome === null && ownProbe.status === "resolved";
  const combat = ownEffect ? context : { ...context, areaDistance, targetsInArea: 1 };
  const pushDistancePair =
    command.shufflePushDistance === undefined
      ? needsHeroSkillShufflePushDistance(skill, command.face)
      : null;
  const needsPushDistance = pushDistancePair !== null;
  const needsChoice =
    command.shuffleChoice === undefined && needsHeroSkillShuffleChoice(skill, command.face);
  // 先校验，拒绝或等待选择均不推进 RNG；方向/距离选择必须在掷骰之前完成。
  const probe = resolveHeroSkill(
    skill,
    {
      ...combat,
      ...(needsChoice ? { shuffleChoice: "push" as const } : {}),
      ...(needsPushDistance && pushDistancePair
        ? { shufflePushDistance: pushDistancePair[0] }
        : {}),
    },
    1,
  );
  if (probe.status === "refused") return rejectBattleCommand(state, probe.reason ?? "技能拒绝结算");
  if (
    (skill.rules?.statuses !== undefined || probe.targetShuffle !== null || needsChoice) &&
    probe.skipped.some((skip) => skip.code === "effect_lines")
  )
    return rejectBattleCommand(state, "已核实状态与同行效果尚未完整支持，整次拒绝");
  if (
    probe.effect === "heal" &&
    (healingForbidden(battle, actor.id) || healingForbidden(battle, target.id))
  )
    return rejectBattleCommand(state, healingForbiddenMessage(battle));
  const statusProbe = applyBattleSkillStatuses(battle, battle.entities, actor.id, [probe]);
  if (statusProbe.status === "refused") return rejectBattleCommand(state, statusProbe.reason);
  if (mode === "validate") return { state, events: [] };
  if (needsPushDistance && pushDistancePair) {
    const choice: PendingChoice = {
      id: `shufflePushDistance:${battle.choiceCursor}:${actor.id}:${skill.id}:${target.id}`,
      prompt: "选择自身 Push 距离",
      actorId: actor.id,
      options: [
        { id: String(pushDistancePair[0]), label: `Push ${pushDistancePair[0]}` },
        { id: String(pushDistancePair[1]), label: `Push ${pushDistancePair[1]}` },
      ],
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "shufflePushDistance", choice, command: { ...command } },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  if (needsChoice) {
    const choice: PendingChoice = {
      id: `shuffle:${battle.choiceCursor}:${actor.id}:${skill.id}:${target.id}`,
      prompt: "选择技能的位移方向",
      actorId: actor.id,
      options: [
        { id: "push", label: "推离 Push" },
        { id: "pull", label: "拉近 Pull" },
      ],
    };
    return {
      state: {
        ...state,
        battle: {
          ...battle,
          choiceCursor: battle.choiceCursor + 1,
          pending: { type: "shuffleDirection", choice, command: { ...command } },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  let roll: number | null = null;
  let resolution = probe;
  if (probe.outcome !== null) {
    roll = resume
      ? resume.roll
      : (trinketAttack?.roll ?? nextBattleRoll(state.seed, battle.rngCursor));
    if (roll === null) return rejectBattleCommand(state, "技能续接缺少原骰面");
    resolution = resolveHeroSkill(skill, combat, roll);
  }
  if (resolution.status === "refused")
    return rejectBattleCommand(state, resolution.reason ?? "技能拒绝结算");
  if (trinketAttack?.preview)
    return {
      state,
      events: [
        { type: "heroSkillResolved", message: "饰品技能预览", actorId: actor.id, roll, resolution },
      ],
    };
  if (command.trinketWindow && !resume && !trinketAttack && roll !== null) {
    const window = beginHeroTrinketWindow(flow, state, command, roll, skill, resolution);
    if (window) return window;
  }
  const current = resume ? state.battle! : battle;
  const effectCombat = {
    ...(resume ? afterHeroOwnCombat(combat, current) : combat),
    ...(state.skillLightBeforeCrit || !state.dungeon
      ? { deferLightCritRecovery: true as const }
      : {}),
  };
  let effects = resolveHeroSkillEffects(skill, effectCombat, roll ?? 1);
  resolution = effects.resolution;
  if (!resume) {
    const own = beginSkillOwnEffects(flow, state, command, roll, effects, undefined, trinketAttack);
    if (own) return own;
  }
  if (current.trinketRuntime) {
    effects = resolveHeroSkillEffects(skill, { ...effectCombat, trinketScope: current }, roll ?? 1);
    resolution = effects.resolution;
  }
  const entities = current.entities.map((entity) =>
    writeResolution(
      entity,
      actor.id,
      target.id,
      resolution,
      heroSkillUsesSelfTarget(skill, command.face),
      effects.critRecoveryDeferred,
    ),
  );
  const damageStoneWindow = beginDamageStoneWindow(
    state,
    command,
    roll,
    effects.healthEffects,
    resume,
    trinketAttack,
  );
  if (damageStoneWindow) return damageStoneWindow;
  const health = applySkillHealth(
    current,
    entities,
    { ...effects, healthEffects: damageStoneHealthEffects(resume, effects.healthEffects) },
    state.seed,
    current.rngCursor + (resume || roll === null ? 0 : 1),
    actor.id,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  if (health.cancelled) return cancelSkillAfterRoll(state, actor.id, health);
  const pressure = beforeTargetShuffle(state, current, health, [resolution]);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const settled = finishHeroSkillStatuses(
    pressure,
    actor.id,
    [resolution],
    effects.critRecoveryDeferred === true,
  );
  if (settled.events.some((event) => event.type === "commandRefused")) return settled;
  const guardedEntities = withAncestor1ReflectionsGuardEntities(
    settled.state,
    settled.state.battle!.entities,
  );
  const syncedBattle = withFleshOneBodyPoolState(
    { ...settled.state.battle!, entities: guardedEntities },
    guardedEntities,
  );
  const casualtyIds = newlyDefeatedIds(battle, syncedBattle.entities);
  const shuffleIntents = [...current.shuffleIntents];
  if (resolution.actorShuffle)
    shuffleIntents.push({
      entityId: actor.id,
      relativeToId: target.id,
      move: resolution.actorShuffle,
    });
  if (resolution.targetShuffle)
    shuffleIntents.push({
      entityId: target.id,
      relativeToId: actor.id,
      move: resolution.targetShuffle,
    });
  const skillEvent: HeroSkillResolvedEvent = {
    ...(resume?.announced ? { phase: "afterOwn" as const } : {}),
    type: "heroSkillResolved",
    message: "英雄技能已结算",
    actorId: actor.id,
    roll,
    resolution,
  };
  const echoed = applyCoveEchoEntityDelta(
    { ...settled.state, battle: syncedBattle },
    battle.entities,
    syncedBattle.entities,
  );
  const result: ApplyResult = {
    state: {
      ...echoed,
      battle: {
        ...(echoed.battle ?? syncedBattle),
        shuffleIntents,
        pending: null,
        shuffleContinuation: shuffleIntents.length
          ? {
              ...skillEvent,
              casualtyIds,
            }
          : null,
      },
    },
    events: [attackEvent(skillEvent, effects.healthEffects), ...settled.events],
  };
  const chained = chainGestatingHeartIchorAfterHeroSkill(
    chainSwinePrinceIEnragedDestructionAfterHeroSkill(result, battle.entities, actor.id),
    battle.entities,
    actor.id,
  );
  if (shuffleIntents.length) return chained;
  return recordEncounterSkill(
    chained,
    skillEvent,
    chained !== result || usesSwinePrinceRoomSetup(state)
      ? newlyDefeatedIds(battle, chained.state.battle!.entities)
      : casualtyIds,
  );
}
