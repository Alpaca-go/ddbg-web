import type { SkillFlow } from "./battle-skill-flow";
import { isPyreCard } from "../../../../data/src/core/bosses/fanatic/pyre";
import { createRng } from "../core/rng";
import { completeMonsterSupport } from "./battle-monster-support";
import { rejectBattleCommand } from "./battle";
import type { ApplyResult, GameEvent, GameState, PendingChoice } from "../core/command";
import { recordEncounterSkill, recordMonsterSkill } from "../dungeon/encounter";
import { resolveShuffle } from "../core/shuffle";
import { triggerBattlePassive } from "./battle-passive";
import {
  readPackSelfShuffleExemptionCardIds,
  runPackAfterEntityShuffled,
  runPackAfterMonsterSkillRecorded,
} from "../core/pack-hooks";
import { monsterShuffleImmune } from "../core/monster-defence";
import { newlyDefeatedIds } from "../dungeon/encounter-state";
import { hasQuirk } from "../core/passive";
import {
  ancestorGlory,
  clearAncestorConditions,
} from "../../core/rooms/ruins-07-tomb-of-ancestor-battle";
import { resumeSkillOwnEffects } from "./battle-own-effects";
import { compareCodeUnits } from "../core/stable-json";
import { applySpikedPit } from "../../core/rooms/ruins-04-spiked-pit-battle";
import { applyTemplarsSpikes } from "../../core/bosses/templars/templars-spikes";
import { applyHeroAreaEntryEffects } from "./battle-hero-area-entry";
import { readHeroPassiveDefence } from "./battle-skill-status";

/** 持有 Balanced 的英雄决定是否少移 1；不改变原技能骰或其他位移意图。 */
export function resolveBalancedShuffle(
  flow: SkillFlow,
  state: GameState,
  optionId: string,
): ApplyResult {
  const b = state.battle;
  const intent = b?.shuffleIntents[0];
  const hero = b?.entities.find((e) => e.id === intent?.entityId);
  if (
    !b ||
    b.pending?.type !== "shuffleReduction" ||
    !intent ||
    !hero ||
    hero.side !== "hero" ||
    !hasQuirk(hero, "Balanced") ||
    intent.balancedChosen ||
    !Number.isSafeInteger(intent.move.distance) ||
    intent.move.distance <= 0 ||
    !["keep", "reduce"].includes(optionId)
  )
    return rejectBattleCommand(state, "Balanced 位移选择已过期或距离无效");
  const result = flow.shuffle({
    ...state,
    battle: {
      ...b,
      pending: null,
      shuffleIntents: [
        {
          ...intent,
          balancedChosen: true,
          move: {
            ...intent.move,
            distance: intent.move.distance - Number(optionId === "reduce"),
          },
        },
        ...b.shuffleIntents.slice(1),
      ],
    },
  });
  return {
    ...result,
    events: [
      {
        type: "passiveTriggered",
        entityId: hero.id,
        trigger: "balancedChoice",
        message: `Balanced：${optionId === "reduce" ? "位移少移 1" : "保持位移距离"}`,
      },
      ...result.events,
    ],
  };
}

/** 逐条应用自身 / 目标位移；选择不重掷技能骰。 */
export function resolveBattleShuffles(
  flow: SkillFlow,
  state: GameState,
  path: readonly string[] = [],
): ApplyResult {
  const battle = state.battle;
  const continuation = battle?.shuffleContinuation;
  if (!battle || !continuation || battle.shuffleIntents.length === 0)
    return rejectBattleCommand(state, "没有待结算的技能位移");
  const selfShuffleExemptionCardIds = readPackSelfShuffleExemptionCardIds(state);
  let next = battle;
  let choices = path;
  const events: GameEvent[] = [];
  while (next.shuffleIntents.length) {
    const intent = next.shuffleIntents[0]!;
    const entity = next.entities.find((entry) => entry.id === intent.entityId);
    const stat = next.heroStats?.find((card) => card.id === entity?.heroStatId);
    const defence = entity?.side === "hero" ? readHeroPassiveDefence(next, entity) : undefined;
    const targetMonster = next.monsters?.find((card) => card.id === entity?.monsterCardId);
    if (entity?.side === "hero" && stat && stat.level !== 1 && !defence)
      return rejectBattleCommand(state, "英雄位移防御不符合限定审批");
    const pyreImmune =
      targetMonster !== undefined &&
      isPyreCard(targetMonster.id) &&
      monsterShuffleImmune(targetMonster);
    const targetConditionImmune = targetMonster?.immuneToTargetConditions === true;
    // 自身效果无视免疫；目标Shuffle在当前A4被免疫，不触发位移被动。
    if (
      entity &&
      (intent.entityId !== continuation.actorId ||
        (!targetConditionImmune &&
          state.chainCrowding &&
          entity.side === "monster" &&
          (!entity.monsterCardId ||
            !selfShuffleExemptionCardIds.includes(entity.monsterCardId)))) &&
      (ancestorGlory(next.areas, entity) ||
        defence?.shuffleImmune ||
        pyreImmune ||
        targetConditionImmune ||
        (targetMonster !== undefined && monsterShuffleImmune(targetMonster)))
    ) {
      next = { ...next, shuffleIntents: next.shuffleIntents.slice(1) };
      choices = [];
      events.push({
        type: "passiveTriggered",
        entityId: entity.id,
        trigger:
          defence?.shuffleImmune ||
          pyreImmune ||
          targetConditionImmune ||
          (targetMonster !== undefined && monsterShuffleImmune(targetMonster))
            ? "shuffleImmunity"
            : "ancestorGlory",
        message: `${entity.id}：免疫目标 Shuffle；技能的自身位移仍会结算`,
      });
      continue;
    }
    // 被技能伤害杀死的目标已移除棋子，不再执行目标位移。
    if (entity?.dead && intent.entityId !== continuation.actorId) {
      next = { ...next, shuffleIntents: next.shuffleIntents.slice(1) };
      choices = [];
      continue;
    }
    if (
      entity?.side === "hero" &&
      hasQuirk(entity, "Balanced") &&
      !intent.balancedChosen &&
      Number.isSafeInteger(intent.move.distance) &&
      intent.move.distance > 0
    ) {
      const choice: PendingChoice = {
        id: `shuffle-reduction:${next.choiceCursor}:${entity.id}`,
        actorId: entity.id,
        prompt: `${entity.id} · Balanced：是否将本次区域与姿态位移各减少 1？`,
        options: [
          { id: "keep", label: `保持位移 ${intent.move.distance}` },
          { id: "reduce", label: `位移少移 1（${intent.move.distance - 1}）` },
        ],
      };
      return {
        state: {
          ...state,
          battle: {
            ...next,
            choiceCursor: next.choiceCursor + 1,
            pending: { type: "shuffleReduction", choice },
          },
        },
        events,
        pendingChoice: choice,
      };
    }
    const prevAreaByEntityId = new Map(next.entities.map((entry) => [entry.id, entry.areaId]));
    const result = resolveShuffle(
      {
        ...next,
        ...(state.chainCrowding
          ? {
              crowding: {
                random: (offset: number) => {
                  const rng = createRng(state.seed);
                  for (let i = 0; i < next.rngCursor + offset; i++) rng.next();
                  return rng.next();
                },
                immovable: (e: import("./battle").BattleEntity) => {
                  const monster = next.monsters?.find((c) => c.id === e.monsterCardId);
                  return e.side === "hero"
                    ? Boolean(
                        readHeroPassiveDefence(next, e)?.shuffleImmune ||
                        ancestorGlory(next.areas, e),
                      )
                    : monster !== undefined && monsterShuffleImmune(monster);
                },
              },
            }
          : {}),
      },
      intent,
      choices,
    );
    if (result.status === "refused") return rejectBattleCommand(state, result.reason);
    if (result.status === "needsChoice") {
      const choice: PendingChoice = {
        id: `shuffle-area:${next.choiceCursor}:${intent.entityId}`,
        prompt: "选择位移的下一步区域",
        actorId:
          continuation.type === "heroSkillResolved" ||
          continuation.type === "heroSkillEmptyAreaResolved"
            ? continuation.actorId
            : intent.entityId === continuation.actorId
              ? continuation.type === "monsterSupportResolved"
                ? continuation.targetId
                : (continuation.shuffleChooserId ?? continuation.resolution.targetId)
              : intent.entityId,
        options: result.options.map((id) => ({ id, label: `区域 ${id}` })),
      };
      return {
        state: {
          ...state,
          battle: {
            ...next,
            choiceCursor: next.choiceCursor + 1,
            pending: { type: "shuffleArea", choice, path: result.path },
          },
        },
        events,
        pendingChoice: choice,
      };
    }
    next = {
      ...next,
      entities: result.entities,
      rngCursor: next.rngCursor + (result.crowdingRolls ?? 0),
      shuffleIntents: next.shuffleIntents.slice(1),
      pending: null,
      shufflePassiveIds: [
        ...(next.shufflePassiveIds ?? []),
        ...(entity?.side === "hero" && (result.path.length > 0 || result.stanceSteps > 0)
          ? [entity.id]
          : []),
      ],
    };
    events.push({
      type: "shuffleResolved",
      message: "区域与姿态位移已结算",
      entityId: intent.entityId,
      path: result.path,
      stanceSteps: result.stanceSteps,
    });
    next = { ...next, entities: clearAncestorConditions(next.areas, next.entities) };
    let pitState: GameState = { ...state, battle: next };
    const pit = applySpikedPit(pitState, intent.entityId);
    if (pit) {
      if (pit.events.some((event) => event.type === "commandRefused")) return pit;
      next = pit.state.battle!;
      pitState = { ...state, battle: next };
      events.push(...pit.events);
    }
    const packShuffleEffects = runPackAfterEntityShuffled(pitState, intent.entityId, result.path);
    if (packShuffleEffects.refused) return packShuffleEffects.refused;
    if (packShuffleEffects.events.length > 0 || packShuffleEffects.state !== pitState) {
      next = packShuffleEffects.state.battle!;
      pitState = { ...state, battle: next };
      events.push(...packShuffleEffects.events);
    }
    const shuffledHero = pitState.battle!.entities.find((entry) => entry.id === intent.entityId);
    if (
      shuffledHero &&
      shuffledHero.side === "hero" &&
      !shuffledHero.dead &&
      result.path.length > 0 &&
      pitState.battle!.areas.find((a) => a.id === shuffledHero.areaId)?.templarsSpikes
    ) {
      const spikes = applyTemplarsSpikes(pitState, intent.entityId, {
        reason: "shuffleIntoSpikes",
        dedupeKey: result.path.join(">"),
      });
      if (spikes) {
        if (spikes.events.some((event) => event.type === "commandRefused")) return spikes;
        next = spikes.state.battle!;
        pitState = { ...state, battle: next };
        events.push(...spikes.events);
      }
    }
    // 技能位移、怪物 Push/Pull 及连锁挤占使英雄进入或经过橙星区时逐步触发压力 +1。
    if (result.path.length > 0) {
      const tele = applyHeroAreaEntryEffects(pitState, intent.entityId, result.path, []);
      if (tele.events.some((event) => event.type === "commandRefused")) return tele;
      next = tele.state.battle!;
      pitState = { ...state, battle: next };
      events.push(...tele.events);
      if (next.encounter?.turn.type === "finished" || next.encounter?.turn.type === "halted") {
        return { state: pitState, events };
      }
    }
    const crowdedHeroes = next.entities
      .filter(
        (entry) =>
          entry.side === "hero" &&
          !entry.dead &&
          entry.id !== intent.entityId &&
          prevAreaByEntityId.get(entry.id) !== undefined &&
          prevAreaByEntityId.get(entry.id) !== entry.areaId,
      )
      .sort((a, b) => compareCodeUnits(a.id, b.id));
    for (const displacedHero of crowdedHeroes) {
      const tele = applyHeroAreaEntryEffects(
        pitState,
        displacedHero.id,
        [displacedHero.areaId],
        [],
      );
      if (tele.events.some((event) => event.type === "commandRefused")) return tele;
      next = tele.state.battle!;
      pitState = { ...state, battle: next };
      events.push(...tele.events);
      if (next.encounter?.turn.type === "finished" || next.encounter?.turn.type === "halted") {
        return { state: pitState, events };
      }
    }
    choices = [];
  }
  if (next.skillPrefix) {
    const passive = triggerBattlePassive(
      next,
      state.seed,
      next.shufflePassiveIds ?? [],
      "shuffled",
    );
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    return resumeSkillOwnEffects(flow, {
      state: { ...state, battle: { ...passive.battle, shufflePassiveIds: [] } },
      events: [...events, ...passive.events],
    });
  }
  if (continuation.type === "monsterSupportResolved") {
    const passive = triggerBattlePassive(
      next,
      state.seed,
      next.shufflePassiveIds ?? [],
      "shuffled",
    );
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    const completed = completeMonsterSupport(
      {
        ...state,
        battle: {
          ...passive.battle,
          pending: null,
          shuffleContinuation: null,
          shufflePassiveIds: [],
        },
      },
      continuation,
    );
    return { ...completed, events: [...events, ...passive.events, ...completed.events] };
  }
  if (continuation.type === "heroSkillEmptyAreaResolved") {
    const passive = triggerBattlePassive(
      next,
      state.seed,
      next.shufflePassiveIds ?? [],
      "shuffled",
    );
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    next = { ...passive.battle, shufflePassiveIds: [] };
    events.push(...passive.events);
    return recordEncounterSkill(
      {
        state: { ...state, battle: { ...next, pending: null, shuffleContinuation: null } },
        events,
      },
      continuation,
      [...(continuation.casualtyIds ?? []), ...newlyDefeatedIds(battle, next.entities)],
    );
  }
  const passive = triggerBattlePassive(next, state.seed, next.shufflePassiveIds ?? [], "shuffled");
  if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
  next = { ...passive.battle, shufflePassiveIds: [] };
  events.push(...passive.events);
  const final = {
    state: { ...state, battle: { ...next, pending: null, shuffleContinuation: null } },
    events,
  };
  const completed = next.shuffleContinuation ?? continuation;
  if (completed.type === "monsterSupportResolved")
    return completeMonsterSupport(final.state, completed);
  if (completed.type === "heroSkillResolved" || completed.type === "heroSkillEmptyAreaResolved") {
    return recordEncounterSkill(final, completed, [
      ...(completed.casualtyIds ?? []),
      ...newlyDefeatedIds(battle, next.entities),
    ]);
  }
  const recorded = recordMonsterSkill(final, completed, [
    ...(completed.casualtyIds ?? []),
    ...newlyDefeatedIds(battle, next.entities),
  ]);
  return runPackAfterMonsterSkillRecorded(
    state,
    recorded,
    completed.actorId,
    completed.skillSlot,
    completed.targetIds ? "multiple" : "single",
  );
}
