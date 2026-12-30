import { continueShufflingHorrorSkill } from "../../core/bosses/shuffling-horror/darkest-shuffling-horror-combat-runtime";
import {
  runPackAfterHeroSkillPressure,
  runPackAfterMonsterAttackWounds,
  runPackAfterMonsterSkillCasualties,
  runPackAfterMonsterSkillTurn,
  runPackBeforeMonsterSkillCasualties,
  runPackBeforeMonsterSkillConditions,
} from "../core/encounter-pack-hooks";
import { ancestor1Fighting } from "../../core/bosses/ancestor/ancestor1-skill-ai";
import {
  applyAncestor1PerfectReplication,
  PERFECT_REPLICATION_SKILL_SLOT,
} from "../../core/bosses/ancestor/ancestor1-perfect-replication";
import {
  summonImperfectReflection,
  IMPERFECT_REPRODUCTION_SKILL_SLOT,
} from "../../core/bosses/ancestor/ancestor1-imperfect-reproduction";
import { ANCESTOR_1_MONSTER_CARD_ID } from "../../core/bosses/ancestor/ancestor1-time-heals-all";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import type {
  ApplyResult,
  GameEvent,
  HeroSkillResolvedEvent,
  HeroSkillEmptyAreaResolvedEvent,
  MonsterSkillResolvedEvent,
} from "../core/command";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { gainDisease, gainNegativeQuirk } from "../core/conditions";
import { battleHeroCardHolders } from "../battle/battle-hero-card-holders";
import { applyBattleSkillStatuses, readHeroPassiveDefence } from "../battle/battle-skill-status";
import { applyPassiveHero } from "../core/passive-runtime";
import { chainTemplarImpalerBodySlamPitTossAfterMonsterSkill } from "../../core/bosses/templars/templars-pit-toss";
import { chainWhiteCellTeleportAfterMonsterSkill } from "../../core/bosses/mammoth-cyst/mammoth-cyst-teleport";
import { runNecromancerSummon } from "../../core/bosses/necromancer/necromancer-summon";
import { STANCES, newlyDefeatedIds } from "./encounter-state";
import { removeCasualties, endAfterCasualties } from "./encounter-casualties";
import { finishTurn } from "./encounter-turn-end";

/** 技能成功才锁定重用；落空仍消耗一个行动。 */
export function recordEncounterSkill(
  result: ApplyResult,
  resolved:
    HeroSkillResolvedEvent | HeroSkillEmptyAreaResolvedEvent | undefined = result.events.find(
    (entry) => entry.type === "heroSkillResolved",
  ),
  casualtyIds: readonly string[] = [],
): ApplyResult {
  const battle = result.state.battle;
  if (!battle?.encounter) return result;
  if (!resolved || battle.encounter.turn.type !== "hero") return result;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const ids = [
    ...casualtyIds,
    ...pressureCasualties(battle, pressure),
    ...(resolved.type === "heroSkillResolved" && resolved.resolution.targetDead
      ? [resolved.resolution.targetId]
      : []),
  ];
  const packAfterHero = runPackAfterHeroSkillPressure(pressure, resolved, ids);
  if (packAfterHero.intercept) return packAfterHero.intercept;
  const removed = removeCasualties(packAfterHero.result, ids);
  const ended = endAfterCasualties(removed);
  if (ended) return ended;
  const state = removed.state;
  const next = state.battle!;
  const turn = battle.encounter.turn;
  const usedSkillIds =
    resolved.type === "heroSkillResolved" && resolved.resolution.outcome === "miss"
      ? turn.usedSkillIds
      : [
          ...turn.usedSkillIds,
          resolved.type === "heroSkillResolved" ? resolved.resolution.skillId : resolved.skillId,
        ];
  const actions = turn.actions - 1;
  if (actions === 0 || next.entities.find((entity) => entity.id === turn.actorId)!.dead)
    return finishTurn(state, turn.actorId, removed.events);
  return {
    ...removed,
    state: {
      ...state,
      battle: {
        ...next,
        encounter: { ...next.encounter!, turn: { ...turn, actions, usedSkillIds } },
      },
    },
  };
}

function applyMonsterAfterAttackWounds(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
): ApplyResult {
  const battle = result.state.battle!;
  if (battle.shuffleIntents.length || battle.shuffleContinuation !== null) return result;
  const actor = battle.entities.find((entity) => entity.id === resolved.actorId);
  const card = battle.monsters?.find((monster) => monster.id === actor?.monsterCardId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    actor.life === undefined ||
    !card ||
    card.verification.unverified
  )
    return result;
  const amount = card.skills.find((skill) => skill.slot === resolved.skillSlot)?.rules
    ?.afterAttackSelfWounds;
  if (amount === undefined) return result;
  const wounds = actor.wounds + amount;
  return {
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) =>
          entity.id === actor.id ? { ...actor, wounds, dead: wounds >= actor.life! } : entity,
        ),
      },
    },
    events: [
      ...result.events,
      {
        type: "passiveTriggered",
        entityId: actor.id,
        trigger: "afterAttackSelfWounds",
        message: `${actor.id}：攻击结算后承受 ${amount} 点伤口`,
      },
    ],
  };
}

/** 已选怪物技能结算完毕才结束回合；反弹死亡 补姿态空位。 */
export function recordMonsterSkill(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[] = [],
  conditionsDone = false,
  remainingConditionTargets?: readonly import("../../core/heroes/hero-skill").HeroSkillResolution[],
): ApplyResult {
  const summoned = runNecromancerSummon(recordMonsterSkill, result, resolved, casualtyIds);
  if (summoned) return summoned;
  const packSummoned = runPackBeforeMonsterSkillConditions(result, resolved, casualtyIds);
  if (packSummoned) return packSummoned;
  if (!conditionsDone) {
    const initial = result.state.battle!;
    const targets = result.events.flatMap((e) =>
      e.type === "monsterSkillTargetsResolved"
        ? e.resolutions
        : e.type === "monsterSkillResolved"
          ? [e.resolution]
          : [],
    );
    // 第四怪癖待选保留未处理目标，已完成的光照/压力/感染不重付。
    const selectedConditionTargets =
      remainingConditionTargets ??
      (targets.length
        ? targets.filter((r) => r.targetDisease || r.targetNegativeQuirk)
        : resolved.resolution.targetDisease || resolved.resolution.targetNegativeQuirk
          ? [resolved.resolution]
          : []);
    const requiresOrderedEffects = selectedConditionTargets.some(
      (r) => r.orderedMonsterTargetEffects || r.targetNegativeQuirk,
    );
    const conditionTargets =
      !remainingConditionTargets && requiresOrderedEffects
        ? [...selectedConditionTargets].sort(
            (a, b) =>
              STANCES.indexOf(initial.entities.find((e) => e.id === a.targetId)!.stance!) -
              STANCES.indexOf(initial.entities.find((e) => e.id === b.targetId)!.stance!),
          )
        : selectedConditionTargets;
    let next = initial;
    const events: GameEvent[] = [...result.events];
    const settlePressure = (): string | null => {
      const pressure = resolveBattlePressure({
        state: { ...result.state, battle: next },
        events: [],
      });
      const refused = pressure.events.find((e) => e.type === "commandRefused");
      if (refused) return refused.message;
      next = pressure.state.battle!;
      events.push(...pressure.events);
      return null;
    };
    // 先完成攻击／暴击压力，再逐名结算目标效果。
    if (!remainingConditionTargets && requiresOrderedEffects) {
      const problem = settlePressure();
      if (problem) return rejectBattleCommand(result.state, problem);
    }
    for (const [conditionIndex, resolution] of conditionTargets.entries()) {
      let hero = next.entities.find((e) => e.id === resolution.targetId)!;
      if (hero.dead) continue;
      const ordered = resolution.orderedMonsterTargetEffects;
      if (ordered) {
        const light = applyBattleSkillStatuses(
          next,
          next.entities,
          resolved.actorId,
          [
            {
              ...resolution,
              actorLightDelta: 0,
              targetLightDelta: ordered.light,
              actorStatusEffects: [],
              targetStatusEffects: [],
            },
          ],
          result.state.seed,
          next.rngCursor,
        );
        if (light.status === "refused") return rejectBattleCommand(result.state, light.reason);
        next = {
          ...next,
          entities: light.entities,
          light: light.light,
          rngCursor: light.rngCursor,
        };
        events.push(...light.events);
        const lightProblem = settlePressure();
        if (lightProblem) return rejectBattleCommand(result.state, lightProblem);
        hero = next.entities.find((e) => e.id === resolution.targetId)!;
        if (hero.dead) continue;
      }
      const quirk = resolution.targetNegativeQuirk;
      const stressAmount = ordered?.stress ?? quirk?.stress;
      if (stressAmount !== undefined) {
        const stress = applyPassiveHero(
          hero,
          { type: "stress", amount: stressAmount },
          result.state.seed,
          next.rngCursor,
          next.light,
          next.provisions,
          readHeroPassiveDefence(next, hero),
        );
        if (stress.status === "refused") return rejectBattleCommand(result.state, stress.reason);
        next = {
          ...next,
          entities: next.entities.map((e) => (e.id === hero.id ? stress.hero : e)),
          rngCursor: stress.cursor,
          provisions: stress.provisions,
        };
        events.push(...stress.events, {
          type: "monsterTargetEffectsResolved",
          entityId: hero.id,
          light: next.light,
          stress: stress.hero.stress!,
          message: quirk
            ? `Offkilter Jig：目标压力${stress.hero.stress}`
            : `Howl：光照降至${next.light}，目标压力${stress.hero.stress}`,
        });
        const stressProblem = settlePressure();
        if (stressProblem) return rejectBattleCommand(result.state, stressProblem);
        hero = next.entities.find((e) => e.id === resolution.targetId)!;
        if (hero.dead) continue;
      }
      const defence = quirk ? undefined : readHeroPassiveDefence(next, hero);
      if (!next.conditions || (!quirk && !defence))
        return rejectBattleCommand(
          result.state,
          quirk ? "负面怪癖需要完整实体牌堆" : "疾病需要完整实体牌堆与已核实免疫栏",
        );
      if (defence?.diseaseImmune) {
        events.push({
          type: "passiveTriggered",
          entityId: hero.id,
          trigger: "diseaseImmunity",
          message: "免疫本次疾病，保留已有疾病，无需抽牌",
          detail: "本次免疫未推进 RNG",
        });
        continue;
      }
      const holders = battleHeroCardHolders(next);
      const acquired = quirk
        ? gainNegativeQuirk(next.conditions, holders, hero.id, result.state.seed, next.rngCursor)
        : gainDisease(next.conditions, holders, hero.id, result.state.seed, next.rngCursor, next);
      if (acquired.status === "refused") return rejectBattleCommand(result.state, acquired.reason);
      next = {
        ...next,
        conditions: acquired.pool,
        rngCursor: acquired.cursor,
        entities: next.entities.map((e) => ({
          ...e,
          ...acquired.heroes.find((h) => h.id === e.id),
        })),
      };
      events.push(
        "diseaseId" in acquired
          ? {
              type: "diseaseAcquired",
              entityId: hero.id,
              diseaseId: acquired.diseaseId,
              ...(acquired.quirkId ? { quirkId: acquired.quirkId } : {}),
              message: "疾病已抽取；重复感染替换旧病并获得负面怪癖",
            }
          : {
              type: "passiveTriggered",
              entityId: hero.id,
              trigger: "negativeQuirkAcquired",
              message: `Offkilter Jig：抽取负面怪癖 ${acquired.quirkId}`,
            },
      );
      if (acquired.replaceOptions?.length) {
        const choice = {
          id: `condition-replace:${next.choiceCursor}:${hero.id}`,
          actorId: hero.id,
          prompt: "获得第四个怪癖：选择替换一张已有正面怪癖",
          options: acquired.replaceOptions.map((id) => ({
            id,
            label: next.conditions!.quirks.find((c) => c.id === id)!.name,
          })),
        };
        return {
          state: {
            ...result.state,
            battle: {
              ...next,
              choiceCursor: next.choiceCursor + 1,
              pending: {
                type: "conditionReplace",
                choice,
                resolved,
                events,
                remainingInfections: conditionTargets.slice(conditionIndex + 1),
                casualtyIds: [
                  ...new Set([...casualtyIds, ...newlyDefeatedIds(initial, next.entities)]),
                ],
              },
            },
          },
          events,
          pendingChoice: choice,
        };
      }
    }
    casualtyIds = [...new Set([...casualtyIds, ...newlyDefeatedIds(initial, next.entities)])];
    result = { ...result, state: { ...result.state, battle: next }, events };
  }
  const battle = result.state.battle;
  if (!battle?.encounter || battle.encounter.turn.type !== "monster") return result;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const afterAttack = runPackAfterMonsterAttackWounds(
    applyMonsterAfterAttackWounds(pressure, resolved),
    resolved,
  );
  if (afterAttack.events.some((e) => e.type === "commandRefused")) return afterAttack;
  const ids = [
    ...casualtyIds,
    ...pressureCasualties(battle, pressure),
    ...(afterAttack === pressure
      ? []
      : newlyDefeatedIds(pressure.state.battle!, afterAttack.state.battle!.entities)),
    ...(resolved.actorDead ? [resolved.actorId] : []),
  ];
  const packBeforeCasualties = runPackBeforeMonsterSkillCasualties(afterAttack, resolved, ids);
  if (packBeforeCasualties) return packBeforeCasualties;
  const removed = removeCasualties(afterAttack, ids);
  const packAfterCasualties = runPackAfterMonsterSkillCasualties(removed, resolved);
  if (packAfterCasualties.intercept) return packAfterCasualties.intercept;
  const morphed = packAfterCasualties.result;
  const post = morphed.state.battle!;
  if (
    !morphed.state.legacyAncestorReplication &&
    !resolved.actorDead &&
    post.shuffleIntents.length === 0 &&
    post.shuffleContinuation === null &&
    ancestor1Fighting(morphed.state) &&
    post.entities.some(
      (entity) =>
        entity.id === resolved.actorId &&
        !entity.dead &&
        entity.monsterCardId === ANCESTOR_1_MONSTER_CARD_ID,
    )
  ) {
    if (resolved.skillSlot === PERFECT_REPLICATION_SKILL_SLOT)
      return applyAncestor1PerfectReplication(morphed.state, resolved.actorId, morphed.events);
    if (resolved.skillSlot === IMPERFECT_REPRODUCTION_SKILL_SLOT)
      return summonImperfectReflection(morphed.state, resolved.actorId, morphed.events);
  }
  const ended = endAfterCasualties(morphed);
  if (ended) return ended;
  if (post.shuffleIntents.length > 0 || post.shuffleContinuation !== null) return morphed;
  if (post.deferTemplarsPitToss === true) {
    const battleRest = { ...post };
    delete battleRest.deferTemplarsPitToss;
    const withPitToss = chainTemplarImpalerBodySlamPitTossAfterMonsterSkill(
      { ...morphed, state: { ...morphed.state, battle: battleRest } },
      resolved,
    );
    return finishTurn(withPitToss.state, resolved.actorId, withPitToss.events);
  }
  const horror = resolved.shufflingHorror;
  if (horror) {
    const applied = continueShufflingHorrorSkill(morphed, horror.effect, horror.hit);
    if (applied.events.some((event) => event.type === "commandRefused")) return applied;
    return finishTurn(applied.state, resolved.actorId, applied.events);
  }
  const withPitToss = chainTemplarImpalerBodySlamPitTossAfterMonsterSkill(morphed, resolved);
  const withTeleport = chainWhiteCellTeleportAfterMonsterSkill(withPitToss, resolved);
  const withTentacles = runPackAfterMonsterSkillTurn(
    withTeleport,
    resolved.actorId,
    resolved.skillSlot,
  );
  return finishTurn(withTentacles.state, resolved.actorId, withTentacles.events);
}
