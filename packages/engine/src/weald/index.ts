import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { registerDungeonBattlePackHooks } from "../shared/core/dungeon-battle-pack-hooks";
import type { WealdRoomTile } from "../../../data/src/weald/tiles/room-tile-geometry";
import { applyWealdBattleSetup, wealdBattleCreationEnabled } from "./battle/dungeon-battle-setup";
import {
  finishHagHigherBattle,
  finishHagIBattle,
  finishPounderHigherBattle,
  finishPounderIBattle,
  finishShriekerHigherBattle,
  finishShriekerIBattle,
  hagHigherRealCombatActive,
  hagIRealCombatActive,
  pounderHigherRealCombatActive,
  pounderIRealCombatActive,
  shriekerHigherRealCombatActive,
  shriekerIRealCombatActive,
} from "./bosses/boss-deploy";
import { buildWealdHigherMonsterCatalog } from "./monsters/higher-monster-catalog";
import { wealdLocalMonsterInstancesThrough } from "./monsters/higher-monster-pool";
import { approvedWealdTaskMonster } from "./monsters/task-monster-catalog";
import {
  fungalResearchProgressFromBattle,
  isFungalResearchQuest,
} from "./quests/p001-fungal-research-quest";
import {
  recordWealdCroneKillOnBattleFinish,
  WEALD_CRONE_EXCEPTION_CARD_ID,
  WEALD_CRONE_EXCEPTION_INSTANCE_ID,
  wealdCroneExceptionObjectiveActive,
} from "./quests/p002-circle-of-witches-spawn";
import {
  isDisinfectionQuest,
  recordDisinfectionOakOnBattleFinish,
} from "./quests/p003-disinfection-quest";
import { selectWealdRoomTile, wealdRoomCardFromUnknown } from "./tiles/room-tile-selection";
import { wealdPackSelected } from "./mechanics";
import { ensureShriekerHigherScriptsRegistered } from "./bosses/shrieker/shrieker-higher";
import { ensurePounderHigherScriptsRegistered } from "./bosses/pounder/pounder-higher";
import { ensureHagIBossScriptRegistered } from "./bosses/hag/hag-i";
import { ensureHagHigherScriptsRegistered } from "./bosses/hag/hag-higher";
import {
  applyHagICauldronBattleStart,
  beginHagIRelease,
  bumpHagIActionRoundCount,
  bumpShriekerIActionCount,
  chainHagICauldronFullAfterIntoThePot,
  clearHagIEmptyCauldron,
  clearPounderIBrigands,
  clearShriekerINest,
  continueHagIIntoPot,
  expandHagIInitiativeDeckSides,
  expandShriekerIInitiative,
  finishHagISkillTurn,
  hagIEmptyCauldronSkipsAction,
  hagShouldEnterActedIdsAfterTurn,
  isPounderMatchmanAction,
  shriekerIActionQuotaReached,
  shriekerINestAllowsEntry,
  shriekerINestHasNoInitiative,
} from "./bosses/encounter";
import { rejectIfWealdZeroCapacityEndTurn } from "./mechanics";
import { continueWealdMonsterSummon } from "./monsters/monster-summon";
import { elderGiantActive, forcedWealdTaskOutsideIds } from "./quests/forced-monsters";
import { applyInfectedDeaths, recordTaskViragoDeaths } from "./quests/higher-task-effects";
import { isNecroticFungusEntity } from "./quests/necrotic-fungus";
import {
  applyPatrolTheWoodsRoundOneInitiative,
  patrolTheWoodsInitiativeTriggered,
  rollPatrolTheWoodsBattleStartD10,
} from "./quests/p005-patrol-the-woods-initiative";
import { endRoundWealdOak, waitingForWealdOak } from "./quests/p011-no-other-way-burning-oak";
import { applyUnprepared } from "./rooms/weald-02-ambush-battle";
import { enablePrecious, endTurnPrecious } from "./rooms/weald-04-stash-battle";
import { endTurnPoisonousRoots } from "./rooms/weald-05-infected-oak-battle";
import { enableAbyssalPuff } from "./rooms/weald-08-fungal-overgrowth-battle";
import {
  enableClearingHeroes,
  enableClearingMonsters,
  endTurnClearingMonster,
} from "./rooms/weald-09-the-clearing-battle";
import { enableOurs } from "./rooms/weald-09-the-clearing-ours";

export function registerWealdBosses() {
  ensureShriekerHigherScriptsRegistered();
  ensureHagIBossScriptRegistered();
  ensureHagHigherScriptsRegistered();
  ensurePounderHigherScriptsRegistered();
}

export function registerWealdPackHooks(): void {
  registerBattlePackHooks({
    packId: "weald",
    allowsAreaEntry: (entities, actor, destination) =>
      shriekerINestAllowsEntry(entities, actor, destination)
        ? { allowed: true }
        : { allowed: false, reason: "Nest 在场时只有 Shrieker 可进入其区域" },
    isMonsterAlliedTargetAction: isPounderMatchmanAction,
  });

  registerEncounterPackHooks({
    packId: "weald",
    hasNoInitiative: (state, entity) =>
      isNecroticFungusEntity(entity) ||
      (Boolean(state) && shriekerINestHasNoInitiative(state!, entity)),
    excludedFromStanceTrack: isNecroticFungusEntity,
    excludedFromCombatVictory: isNecroticFungusEntity,
    preventsVictoryOnAllMonstersDefeated: waitingForWealdOak,
    expandInitiativeDeckSides: (deck, battle, state) => {
      let next = deck;
      if (
        elderGiantActive(state) &&
        battle.entities.some((e) => e.id === "monster-deck:weald:p017" && !e.dead)
      )
        next = [...next, "monster"];
      next = expandHagIInitiativeDeckSides(next, battle, state);
      next = expandShriekerIInitiative(next, battle, state);
      return next;
    },
    rollRoundOneInitiativePreShuffle: (state, seed, cursor) =>
      state.dungeon?.questDistribution?.questId === "quest:weald:p005"
        ? rollPatrolTheWoodsBattleStartD10(seed, cursor)
        : undefined,
    adjustRoundOneInitiativePostShuffle: (state, deck, roll) =>
      applyPatrolTheWoodsRoundOneInitiative(deck, patrolTheWoodsInitiativeTriggered(state, roll)),
    clearRoundTracking: (battle, state) => {
      const {
        hagActionsThisRound: _hagRoundActions,
        shriekerActionsThisRound: _shriekerRoundActions,
        hagSecondSkillPending: _hagSecond,
        ...rest
      } = battle;
      void _hagRoundActions;
      void _shriekerRoundActions;
      void _hagSecond;
      return {
        ...rest,
        ...(state && elderGiantActive(state) ? { wealdElderActions: 0 } : {}),
      };
    },
    prepareBattleStartPreBoss: (state, command) => {
      const monsterClearingState = command.wealdClearingMonsters
        ? enableClearingMonsters(state)
        : state;
      const clearingState = command.wealdClearingHeroes
        ? enableClearingHeroes(monsterClearingState)
        : monsterClearingState;
      const oursState = command.wealdOurs ? enableOurs(clearingState) : clearingState;
      const puffState = command.wealdAbyssalPuff ? enableAbyssalPuff(oursState) : oursState;
      const roomState = command.wealdPrecious ? enablePrecious(puffState) : puffState;
      return command.wealdUnprepared
        ? applyUnprepared(roomState)
        : { state: roomState, events: [] };
    },
    afterArmyBattleStart: applyHagICauldronBattleStart,
    beforeFinishTurnStart: (result, context) =>
      beginHagIRelease(result, {
        type: "turnStart",
        actorId: context.actorId,
        dead: context.dead,
        stunned: context.stunned,
        casualtyIds: context.casualtyIds,
      }),
    monsterSkipsAction: (state, actorId) =>
      hagIEmptyCauldronSkipsAction(state, actorId) ? "Weald W4：空锅不执行动作，结束回合" : null,
    beforeFinishTurn: finishHagISkillTurn,
    rejectFinishTurn: rejectIfWealdZeroCapacityEndTurn,
    onFinishTurnMid: endTurnPoisonousRoots,
    onFinishTurnLate: (state, actorId, events) => {
      let currentState = state;
      let currentEvents = events;
      const clearing = endTurnClearingMonster(currentState, actorId, currentEvents);
      if (clearing) {
        if (clearing.events.some((e) => e.type === "commandRefused")) return clearing;
        currentState = clearing.state;
        currentEvents = clearing.events;
      }
      const precious = endTurnPrecious(currentState, actorId, currentEvents);
      if (precious) return precious;
      return clearing ? { state: currentState, events: currentEvents } : null;
    },
    recordTurnActionCount: (state, actor) => {
      let next = bumpHagIActionRoundCount(state, actor.id);
      next = bumpShriekerIActionCount(next, actor.id);
      if (elderGiantActive(next, actor.id)) {
        next = {
          ...next,
          battle: { ...next.battle!, wealdElderActions: (next.battle!.wealdElderActions ?? 0) + 1 },
        };
      }
      return next;
    },
    actionQuotaReached: (state, actor) =>
      hagShouldEnterActedIdsAfterTurn(state, actor.id) &&
      shriekerIActionQuotaReached(state, actor.id) &&
      (!elderGiantActive(state, actor.id) || (state.battle!.wealdElderActions ?? 0) >= 2),
    onRoundEnd: endRoundWealdOak,
    beforeRemoveCasualties: (result, ids) => {
      const afterVirago = recordTaskViragoDeaths(result, ids);
      return applyInfectedDeaths(afterVirago, ids);
    },
    clearCompanionCasualties: (result, ids) => {
      let current = clearHagIEmptyCauldron(result, ids);
      current = clearPounderIBrigands(current.result, current.ids);
      current = clearShriekerINest(current.result, current.ids);
      return current;
    },
    afterHeroSkillPressure: (result, resolved, casualtyIds) => {
      const release = beginHagIRelease(result, { type: "heroSkill", resolved, casualtyIds });
      return release ? { intercept: release, result } : { result };
    },
    beforeMonsterSkillConditions: continueWealdMonsterSummon,
    beforeMonsterSkillCasualties: (result, resolved, casualtyIds) =>
      beginHagIRelease(result, { type: "monsterSkill", resolved, casualtyIds }),
    afterMonsterSkillCasualties: (result, resolved) => {
      const hagSecond = continueHagIIntoPot(result, resolved);
      if (hagSecond) return { intercept: hagSecond, result };
      return { result: chainHagICauldronFullAfterIntoThePot(result, resolved) };
    },
  });

  registerDungeonBattlePackHooks({
    packId: "weald",
    selectRoomTile: (d, roomCard, tileId) => {
      const wealdCard = wealdRoomCardFromUnknown(roomCard);
      if (!wealdCard || !wealdPackSelected(d?.contentPacks)) return null;
      const selected = selectWealdRoomTile(wealdCard, tileId);
      return selected.status === "matched"
        ? {
            status: "matched",
            packId: "weald",
            tile: selected.tile,
            deployment: selected.deployment,
          }
        : { status: "unmatched" };
    },
    checkMonsterLevelAllowance: (d, spawn, card) => {
      if (
        wealdPackSelected(d.contentPacks) &&
        wealdCroneExceptionObjectiveActive(d) &&
        spawn.instanceId === WEALD_CRONE_EXCEPTION_INSTANCE_ID &&
        card.id === WEALD_CRONE_EXCEPTION_CARD_ID &&
        card.level === 2
      ) {
        return { kind: "bypass" };
      }
      if (
        d.wealdHigherQuestOffers === "tasks-v1" &&
        forcedWealdTaskOutsideIds(d).includes(spawn.instanceId) &&
        JSON.stringify(card) === JSON.stringify(approvedWealdTaskMonster(card.id))
      ) {
        return { kind: "forced" };
      }
      const poolLevel =
        d.monsterPool?.wealdSourceVersion === "higher-v1" &&
        (d.monsterPool.wealdMonsterLevel === 2 || d.monsterPool.wealdMonsterLevel === 3)
          ? d.monsterPool.wealdMonsterLevel
          : 1;
      const wealdLocal =
        wealdPackSelected(d.contentPacks) &&
        d.monsterPool?.location === "weald" &&
        (d.monsterPool.wealdInstances?.some(
          (entry) =>
            entry.instanceId === spawn.instanceId &&
            entry.cardId === card.id &&
            entry.stanceSlots === spawn.stanceSlots,
        ) ||
          ((poolLevel === 2 || poolLevel === 3) &&
            wealdLocalMonsterInstancesThrough(poolLevel).some(
              (entry) =>
                entry.instanceId === spawn.instanceId &&
                entry.cardId === card.id &&
                entry.stanceSlots === spawn.stanceSlots,
            )));
      if (!wealdLocal) return null;
      if (card.level === 1) {
        return { kind: "local", expectedLevel: 1, higherApproved: false };
      }
      const approvedWealdHigher =
        ((d.whisperingWoodsQuest === true && d.questDistribution?.questId === "quest:weald:p015") ||
          d.wealdHigherQuestOffers === "tasks-v1") &&
        d.monsterPool?.wealdSourceVersion === "higher-v1" &&
        (card.level === 2 || card.level === 3) &&
        card.level <= poolLevel &&
        JSON.stringify(card) ===
          JSON.stringify(
            buildWealdHigherMonsterCatalog(card.level).find((entry) => entry.id === card.id),
          );
      return {
        kind: "local",
        expectedLevel: approvedWealdHigher ? card.level : 1,
        higherApproved: approvedWealdHigher,
      };
    },
    configureBattleSetup: (d, battleSetup, tile) => {
      const wealdTile = tile as WealdRoomTile;
      const enabled = wealdBattleCreationEnabled(d, wealdTile);
      return applyWealdBattleSetup(battleSetup, wealdTile, enabled);
    },
    adjustCreatedBattle: (d, battle) =>
      isDisinfectionQuest(d) && d.disinfectedOakRoomIds?.includes(d.position)
        ? { ...battle, infectedOakDisinfected: true }
        : battle,
    finishBossBattle: (state) => {
      if (shriekerHigherRealCombatActive(state)) return finishShriekerHigherBattle(state);
      if (shriekerIRealCombatActive(state)) return finishShriekerIBattle(state);
      if (pounderIRealCombatActive(state)) return finishPounderIBattle(state);
      if (pounderHigherRealCombatActive(state)) return finishPounderHigherBattle(state);
      if (hagIRealCombatActive(state)) return finishHagIBattle(state);
      if (hagHigherRealCombatActive(state)) return finishHagHigherBattle(state);
      return null;
    },
    patchDungeonOnBattleFinish: ({
      dungeon: d,
      battle: b,
      victory,
      clearsRoom,
      roomKind,
      activeCardId,
      defeatedMonsterCardIds,
    }) => {
      const withCrone = recordWealdCroneKillOnBattleFinish(d, defeatedMonsterCardIds);
      const cronePatch =
        withCrone !== d
          ? {
              ...(withCrone.questExceptionComponentAvailable !== undefined
                ? { questExceptionComponentAvailable: withCrone.questExceptionComponentAvailable }
                : {}),
              ...(withCrone.questExceptionCroneKills !== undefined
                ? { questExceptionCroneKills: withCrone.questExceptionCroneKills }
                : {}),
            }
          : {};
      const fungalProgress =
        victory && clearsRoom && isFungalResearchQuest(d)
          ? fungalResearchProgressFromBattle(d, b, roomKind)
          : null;
      const disinfectionProgress =
        victory && clearsRoom && roomKind === "objective"
          ? recordDisinfectionOakOnBattleFinish(d, b.infectedOakDisinfected === true)
          : null;
      const questId = d.questDistribution?.questId;
      return {
        ...cronePatch,
        ...(fungalProgress ?? {}),
        ...(fungalProgress?.fungalResearchObjectiveMet && roomKind === "objective"
          ? {
              fungalResearchSecuredRoomCardIds: [
                ...(d.fungalResearchSecuredRoomCardIds ?? []),
                activeCardId,
              ],
            }
          : {}),
        ...(disinfectionProgress ?? {}),
        ...(victory &&
        roomKind === "objective" &&
        d.wealdHigherQuestOffers === "tasks-v1" &&
        questId === "quest:weald:p009"
          ? { wealdSecuredRoomCardIds: [...(d.wealdSecuredRoomCardIds ?? []), activeCardId] }
          : {}),
      };
    },
  });
}

export { WEALD_BOSS_IDENTITIES, WEALD_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { WealdBossIdentity } from "./catalog";
