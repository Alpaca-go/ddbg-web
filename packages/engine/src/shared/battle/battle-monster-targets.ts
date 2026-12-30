import type { SkillFlow } from "./battle-skill-flow";
import {
  addWarrensWeaponryBleed,
  warrensRoomAttackBonus,
} from "../../warrens/rooms/room-effects-runtime";
import { ECHOING_LIGHT } from "../../../../data/src/core/bosses/shuffling-horror/shuffling-horror";
import { withToxicMushrooms } from "../../weald/rooms/weald-01-fungal-spores-battle";
import { beginDamageStoneWindow, damageStoneHealthEffects } from "./battle-damage-stone";
import { distance, rejectBattleCommand, skillTargetView, writeResolution } from "./battle";
import type { BattleEntity } from "./battle";
import { applySkillHealth } from "./battle-health";
import { applyBattleSkillStatuses } from "./battle-skill-status";
import {
  multiTargetHealthEffects,
  projectActorWounds,
} from "../../core/heroes/hero-skill-actor-health";
import type { ApplyResult, GameState, MonsterSkillTargetsResolvedEvent } from "../core/command";
import { monsterCombatThreatDamageBonus } from "../../core/bosses/threat-passive-runtime";
import { alphaSwineCritBonus } from "../../warrens/quests/p012-alpha-swine";
import {
  stygianBossCritApplies,
  warrensStygianBossCritBonus,
} from "../../core/bosses/stygian-boss-crit";
import { newlyDefeatedIds } from "../dungeon/encounter-state";
import { nextBattleRoll } from "./battle-roll";
import { recordMonsterSkill } from "../dungeon/encounter";
import {
  needsMonsterSkillShuffleChoice,
  resolveMonsterSkillEffects,
  readMonsterAttackView,
} from "../core/monster-skill";
import { applyPackMonsterSkillHealthEffects, trackPackWounds } from "../core/pack-hooks";
import type { ShuffleIntent } from "../core/shuffle";
import type { MonsterCardView, MonsterCombatState } from "../core/monster-skill";
import type { PlayMonsterSkillCommand } from "./battle-monster";
import { beginSkillOwnEffects, afterMonsterOwnCombat } from "./battle-own-effects";
import type { SkillPrefix } from "./battle-own-effects";
import { beforeTargetShuffle } from "./battle-target-pressure";
import {
  TEMPLAR_BODY_SLAM_SKILL_SLOT,
  TEMPLAR_IMPALER_MONSTER_CARD_ID,
} from "../../core/bosses/templars/templars-skills";
import { templarsProductionCombatActive } from "../../core/bosses/templars/templars-i-deploy";
import { resolveCoveMonsterSkillTriggers } from "../../cove/bosses/monster-action";

const stances = ["aggressive", "defensive", "ranged", "support"];

/** AI 先选区域，再按 Guard / 姿态挑英雄，共用一个技能骰。 */
export function playMonsterSkillTargets(
  flow: SkillFlow,
  state: GameState,
  command: PlayMonsterSkillCommand,
  actor: BattleEntity,
  primary: BattleEntity,
  card: MonsterCardView,
  max: number,
  resume?: SkillPrefix,
): ApplyResult {
  const battle = resume?.original ?? state.battle!;
  const attack = readMonsterAttackView(card, command.skillSlot);
  if (attack.status === "refused") return rejectBattleCommand(state, attack.reason);
  const candidates = battle.entities.filter(
    (e) => e.side === "hero" && !e.dead && e.areaId === primary.areaId,
  );
  if (candidates.some((e) => !e.stance || !stances.includes(e.stance)))
    return rejectBattleCommand(state, "多目标排序缺少已核实姿态");
  const hasGuardInArea = candidates.some((e) => e.guard);
  const keepPrimaryFirst = (!hasGuardInArea || primary.guard) && candidates.length > max;
  const targets = [...candidates]
    .sort(
      (a, b) =>
        (keepPrimaryFirst ? Number(b.id === primary.id) - Number(a.id === primary.id) : 0) ||
        Number(b.guard) - Number(a.guard) ||
        stances.indexOf(a.stance!) - stances.indexOf(b.stance!),
    )
    .slice(0, max)
    .sort(
      (a, b) =>
        Number(b.guard) - Number(a.guard) ||
        stances.indexOf(a.stance!) - stances.indexOf(b.stance!),
    );
  const steps = distance(battle.areas, actor.areaId, primary.areaId);
  if (steps === null) return rejectBattleCommand(state, "英雄目标区域不可达");
  const heights = { low: 0, normal: 1, high: 2 };
  const ids = new Set(targets.map((e) => e.id));
  const neighbors = candidates
    .filter((e) => !ids.has(e.id))
    .map((e) => ({ ...e, stress: e.stress! }));
  let contexts: MonsterCombatState[] = targets.map((target) => ({
    actor: {
      id: actor.id,
      wounds: actor.wounds,
      ...(actor.buffStacks === undefined ? {} : { buffStacks: actor.buffStacks }),
      ...(actor.shuffleResist === undefined ? {} : { shuffleResist: actor.shuffleResist }),
    },
    target: skillTargetView(target, battle),
    areaDistance: steps,
    ...(battle.areas.some((area) => area.id === target.areaId && area.monsterAttackAccuracyBonus)
      ? { roomAccuracyBonus: 1 as const }
      : {}),
    light: battle.light,
    targetsInArea: targets.length,
    targetAreaLower:
      heights[battle.areas.find((a) => a.id === actor.areaId)!.elevation] >
      heights[battle.areas.find((a) => a.id === primary.areaId)!.elevation],
    guardedHeroOmitted:
      !targets.some((e) => e.guard) &&
      battle.entities.some((e) => e.side === "hero" && !e.dead && e.guard),
    untargetedHeroesBesideTarget: neighbors,
    ...((command.shuffleChoices?.[target.id] ?? command.shuffleChoice) === undefined
      ? {}
      : { shuffleChoice: command.shuffleChoices?.[target.id] ?? command.shuffleChoice }),
    threatFlatDamageBonus: monsterCombatThreatDamageBonus(state.dungeon, card),
    roomDamageBonus: warrensRoomAttackBonus(state, actor.id),
    stygianBossCrit: stygianBossCritApplies(state.dungeon?.mode, card.id),
    questMonsterCritBonus:
      alphaSwineCritBonus(state.dungeon, card.id) +
      warrensStygianBossCritBonus(state.dungeon, card.id),
  }));
  const missingChoice = needsMonsterSkillShuffleChoice(card, command.skillSlot)
    ? contexts.find((c) => c.shuffleChoice === undefined)
    : undefined;
  const resolve = (roll: number, probe = false) =>
    contexts.map((c) =>
      resolveMonsterSkillEffects(
        card,
        command.skillSlot,
        {
          ...c,
          ...(probe && c.shuffleChoice === undefined ? { shuffleChoice: "push" as const } : {}),
        },
        roll,
      ),
    );
  const invalid = (effects: ReturnType<typeof resolve>) =>
    effects.find(
      (e) => e.status === "refused" || (e.status === "resolved" && e.resolution.skipped.length > 0),
    );
  const probes = resolve(1, true);
  const probe = invalid(probes);
  if (probe)
    return rejectBattleCommand(
      state,
      probe.status === "refused" ? probe.reason : "多目标未知效果尚未接入，整次拒绝",
    );
  const statusProbe = applyBattleSkillStatuses(
    battle,
    battle.entities,
    actor.id,
    probes.flatMap((e) =>
      e.status === "resolved"
        ? [
            {
              ...e.resolution,
              targetStatusEffects:
                attack.view.rules?.statuses?.filter((s) => s.scope === "target") ??
                e.resolution.targetStatusEffects ??
                [],
            },
          ]
        : [],
    ),
  );
  if (statusProbe.status === "refused") return rejectBattleCommand(state, statusProbe.reason);
  if (missingChoice) {
    const choice = {
      id: `monster-targets-shuffle:${battle.choiceCursor}:${missingChoice.target.id}`,
      actorId: missingChoice.target.id,
      prompt: "为这名英雄选择怪物技能的位移方向",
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
          pending: {
            type: "shuffleDirection",
            choice,
            command,
            shuffleTargetId: missingChoice.target.id,
          },
        },
      },
      events: [],
      pendingChoice: choice,
    };
  }
  const noAttackRoll =
    attack.noAttackRoll === true ||
    (card.id === "monster_medium:weald:p015" && command.skillSlot === 3);
  const roll = noAttackRoll
    ? 1
    : resume
      ? resume.roll!
      : nextBattleRoll(state.seed, battle.rngCursor);
  const current = resume ? state.battle! : battle;
  if (resume)
    contexts = contexts.map((context) =>
      afterMonsterOwnCombat(
        context,
        current,
        targets.map((target) => target.id),
      ),
    );
  let effects = resolve(roll);
  const failure = invalid(effects);
  if (failure)
    return rejectBattleCommand(
      state,
      failure.status === "refused" ? failure.reason : "多目标效果不完整，整次拒绝",
    );
  let results = effects.filter((e) => e.status === "resolved");
  if (!resume) {
    const own = beginSkillOwnEffects(
      flow,
      state,
      command,
      noAttackRoll ? null : roll,
      results[0]!,
      results,
    );
    if (own) return own;
  }
  if (current.trinketRuntime) {
    contexts = contexts.map((c) => ({ ...c, trinketScope: current }));
    effects = resolve(roll);
    results = effects.filter((e) => e.status === "resolved");
  }
  const horrorEffect = battle.monsterAction?.shufflingHorrorEffect;
  const resolutions = results.map(({ resolution }, index) =>
    horrorEffect === "summonMissingSupports"
      ? {
          ...resolution,
          targetLightDelta: 0,
          actorLightDelta: index === 0 ? ECHOING_LIGHT.amount : 0,
        }
      : addWarrensWeaponryBleed(state, actor.id, resolution),
  );
  const representative = resolutions.find((r) => r.outcome === "crit") ?? resolutions[0]!;
  const healthEffects = multiTargetHealthEffects(results);
  const actorWounds = projectActorWounds(
    actor.id,
    current.entities.find((entry) => entry.id === actor.id)!.wounds,
    healthEffects,
  );
  const actorDead = actorWounds >= card.life;
  const entities = current.entities.map((entity) => {
    const resolution = resolutions.find((r) => r.targetId === entity.id) ?? representative;
    const updated = writeResolution(
      entity,
      actor.id,
      resolution.targetId,
      { ...resolution, actorWounds },
      false,
    );
    return entity.id === actor.id ? { ...updated, dead: actorDead } : updated;
  });
  const damageStoneWindow = beginDamageStoneWindow(state, command, roll, healthEffects, resume);
  if (damageStoneWindow) return damageStoneWindow;
  const adjustedHealthEffects = applyPackMonsterSkillHealthEffects(
    state,
    actor.id,
    damageStoneHealthEffects(resume, healthEffects),
  );
  const health = applySkillHealth(
    current,
    entities,
    {
      resolution: representative,
      healthEffects: adjustedHealthEffects,
    },
    state.seed,
    current.rngCursor + Number(!resume && !noAttackRoll),
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  const pressure = beforeTargetShuffle(state, current, health, resolutions);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const statuses = applyBattleSkillStatuses(
    pressure.state.battle!,
    pressure.state.battle!.entities,
    actor.id,
    resolutions,
    state.seed,
    pressure.state.battle!.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  const event: MonsterSkillTargetsResolvedEvent = {
    ...(attack.necromancerSummon && resolutions.some((r) => r.outcome !== "miss")
      ? { summonTargetAreaId: primary.areaId }
      : {}),
    ...(attack.wealdSummon && resolutions.some((r) => r.outcome !== "miss")
      ? { wealdSummon: attack.wealdSummon }
      : {}),
    ...(resume?.announced ? { phase: "afterOwn" as const } : {}),
    type: "monsterSkillTargetsResolved",
    message: "怪物多目标攻击已共用一次掷骰结算",
    actorId: actor.id,
    skillSlot: command.skillSlot,
    roll: noAttackRoll ? null : roll,
    actorDead,
    resolutions,
  };
  const intents: ShuffleIntent[] = [];
  if (representative.actorShuffle)
    intents.push({
      entityId: actor.id,
      relativeToId: primary.id,
      move: representative.actorShuffle,
    });
  for (const r of resolutions)
    if (r.targetShuffle)
      intents.push({ entityId: r.targetId, relativeToId: actor.id, move: r.targetShuffle });
  const deferTemplarsPitToss =
    templarsProductionCombatActive(state) &&
    intents.length > 0 &&
    actor.monsterCardId === TEMPLAR_IMPALER_MONSTER_CARD_ID &&
    command.skillSlot === TEMPLAR_BODY_SLAM_SKILL_SLOT &&
    representative.outcome !== "miss";
  const casualtyIds = newlyDefeatedIds(battle, statuses.entities);
  const continuation = {
    ...event,
    type: "monsterSkillResolved" as const,
    resolution: representative,
    ...(horrorEffect && {
      shufflingHorror: {
        effect: horrorEffect,
        hit: resolutions.some(({ outcome }) => outcome === "hit" || outcome === "crit"),
      },
    }),
    casualtyIds,
    targetIds: targets.map((e) => e.id),
    shuffleChooserId: primary.id,
  };
  const applied = {
    state: {
      ...pressure.state,
      battle: {
        ...pressure.state.battle!,
        monsterAction: null,
        pending: null,
        entities: statuses.entities,
        light: statuses.light,
        rngCursor: statuses.rngCursor,
        ...(deferTemplarsPitToss ? { deferTemplarsPitToss: true as const } : {}),
        shuffleIntents: intents,
        shuffleContinuation: intents.length ? continuation : null,
      },
    },
    events: [event, ...pressure.events, ...statuses.events],
  };
  const roomApplied = withToxicMushrooms(
    state,
    applied,
    command.toxicMushrooms,
    actor.id,
    resolutions,
  );
  if (roomApplied.events.some((event) => event.type === "commandRefused")) return roomApplied;
  if (intents.length) return roomApplied;
  const recorded = recordMonsterSkill(
    trackPackWounds(state, roomApplied),
    continuation,
    casualtyIds,
  );
  return resolveCoveMonsterSkillTriggers(state, recorded, actor.id, command.skillSlot, "multiple");
}
