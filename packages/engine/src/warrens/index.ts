import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { registerDungeonBattlePackHooks } from "../shared/core/dungeon-battle-pack-hooks";
import type { WarrensRoomTile } from "../../../data/src/warrens/tiles/room-tile-geometry";
import { ensureSwinePrinceIBossScriptRegistered } from "./bosses/swine-prince/swine-prince-i";
import { ensureSwinePrinceIIBossScriptRegistered } from "./bosses/swine-prince/swine-prince-ii";
import { ensureFleshIIBossScriptRegistered } from "./bosses/flesh/flesh-ii";
import { ensureFleshIBossScriptRegistered } from "./bosses/flesh/flesh-i";
import { finishActiveWarrensBossBattle } from "./bosses/boss-deploy";
import { continueVvulfIGetThem } from "./bosses/vvulf/vvulf-i-summon";
import { applyVvulfIBrigandAmbush } from "./bosses/vvulf/vvulf-i-threat";
import { ensureVvulfIBossScriptRegistered } from "./bosses/vvulf/vvulf-i";
import {
  clearVvulfCompanions,
  expandVvulfInitiative,
  recordVvulfTurn,
  vvulfActionQuotaReached,
} from "./bosses/vvulf/vvulf-i-turn";
import {
  applyFleshIOneBodyBattleStart,
  moveOtherFleshPartsAtTurnEnd,
  settleFleshIOneBodyCasualties,
  usesFleshIRoomSetup,
} from "./bosses/flesh/flesh-i-combat-runtime";
import {
  applySwinePrinceIWilburBattleStart,
  expandSwinePrinceInitiativeDeck,
  recordSwinePrinceTurn,
  swinePrinceActionQuotaReached,
  usesSwinePrinceRoomSetup,
} from "./bosses/swine-prince/swine-prince-i-combat-runtime";
import {
  applyWarrensBattleSetup,
  warrensBattleCreationEnabled,
} from "./battle/dungeon-battle-setup";
import { warrensPackSelected } from "./mechanics";
import { selectWarrensRoomTile, warrensRoomCardFromUnknown } from "./tiles/room-tile-selection";
import type { MonsterSkillResolvedEvent } from "../shared/core/command";
import {
  adjustWarrensMonsterSkillHealthEffects,
  applyWarrensFoulThroneBattleStart,
  applyWarrensInfectedWeaponryBleed,
  applyWarrensSewageOrWater,
  applyWarrensBossRoomEntry,
  beginMonsterTurnWarrensRottenFood,
} from "./rooms/room-effects-runtime";
import { resolveWarrensRoomTurnEnd } from "./rooms/encounter";
import {
  WARRENS_LEVEL_ONE_MONSTER_INSTANCES,
  WARRENS_LEVEL_TWO_MONSTER_INSTANCES,
} from "./monsters/monster-pool";
import { prepareWormSquashBattleCatalog, recordWormSquashKill } from "./quests/p004-worm-squash";
import { prepareRingleadersBattleCatalog } from "./quests/p006-ringleaders";
import {
  prepareCarrionInfestationBattleCatalog,
  replaceCarrionInfestationCasualties,
} from "./quests/p007-carrion-infestation";
import {
  prepareBaitThemOutBattleCatalog,
  recordBaitThemOutKill,
} from "./quests/p008-bait-them-out";
import { applyANewBreedConditionImmunity } from "./quests/p010-a-new-breed";

export function registerWarrensBosses() {
  ensureSwinePrinceIBossScriptRegistered();
  ensureSwinePrinceIIBossScriptRegistered();
  ensureFleshIBossScriptRegistered();
  ensureFleshIIBossScriptRegistered();
  ensureVvulfIBossScriptRegistered();
}

export function registerWarrensPackHooks(): void {
  registerBattlePackHooks({
    packId: "warrens",
    afterEntityShuffled: (state, entityId) => applyWarrensSewageOrWater(state, entityId, true),
    afterHeroEnteredAreas: applyWarrensBossRoomEntry,
    adjustMonsterSkillHealthEffects: adjustWarrensMonsterSkillHealthEffects,
    afterMonsterSkillRecorded: (before, result, actorId, skillSlot, targetMode) => {
      if (skillSlot < 0) return result;
      const targetIds =
        targetMode === "multiple"
          ? ((
              result.events.find((e) => e.type === "monsterSkillTargetsResolved") as
                import("../shared/core/command").MonsterSkillTargetsResolvedEvent | undefined
            )?.resolutions.map((r) => r.targetId) ?? [])
          : result.events.find(
                (e): e is MonsterSkillResolvedEvent => e.type === "monsterSkillResolved",
              )?.resolution.targetId
            ? [
                result.events.find(
                  (e): e is MonsterSkillResolvedEvent => e.type === "monsterSkillResolved",
                )!.resolution.targetId,
              ]
            : [];
      let current = result;
      for (const targetId of targetIds) {
        const bleed = applyWarrensInfectedWeaponryBleed(
          current.state,
          actorId,
          targetId,
          current.events,
        );
        if (bleed) current = bleed;
      }
      return current;
    },
  });

  registerEncounterPackHooks({
    packId: "warrens",
    beforeMonsterSkillConditions: continueVvulfIGetThem,
    expandInitiativeDeckSides: (deck, battle, state) =>
      expandVvulfInitiative(expandSwinePrinceInitiativeDeck(deck, battle, state), battle, state),
    recordTurnActionCount: (state, actor) =>
      recordVvulfTurn(recordSwinePrinceTurn(state, actor), actor),
    actionQuotaReached: (state, actor) =>
      swinePrinceActionQuotaReached(state, actor) && vvulfActionQuotaReached(state, actor),
    afterPyreBattleStart: (state) => {
      const oneBody = applyFleshIOneBodyBattleStart(state);
      if (oneBody.events.some((entry) => entry.type === "commandRefused")) return oneBody;
      const wilbur = applySwinePrinceIWilburBattleStart(oneBody.state);
      return {
        state: wilbur.state,
        events: [...oneBody.events, ...wilbur.events],
      };
    },
    afterFirstRoundDeckDealt: (state) =>
      applyVvulfIBrigandAmbush(
        applyWarrensFoulThroneBattleStart(state),
        state.battle?.entities.flatMap(({ side, dead, monsterCardId }) =>
          side === "monster" && !dead && monsterCardId ? [monsterCardId] : [],
        ) ?? [],
      ),
    beforeRemoveCasualties: replaceCarrionInfestationCasualties,
    clearCompanionCasualties: (result, ids) => {
      const flesh = settleFleshIOneBodyCasualties(result, ids);
      return clearVvulfCompanions(flesh.result, flesh.ids);
    },
    onTurnStartAfterStatus: (result, actorId) =>
      result.state.dungeon?.monsterPool?.warrensSourceVersion !== undefined
        ? beginMonsterTurnWarrensRottenFood(result, actorId)
        : null,
    // Retain the historical turn-start result for saves predating formal Warrens expeditions.
    beforeFinishTurnStart: (result, { actorId }) =>
      usesFleshIRoomSetup(result.state) ||
      usesSwinePrinceRoomSetup(result.state) ||
      result.state.dungeon?.monsterPool?.warrensSourceVersion !== undefined
        ? null
        : (beginMonsterTurnWarrensRottenFood(result, actorId) ?? result),
    onFinishTurnEarly: (state, actorId, events) => {
      const warrens = resolveWarrensRoomTurnEnd(state, actorId, events);
      return {
        stop: warrens.stop,
        result: warrens.stop
          ? warrens.result
          : moveOtherFleshPartsAtTurnEnd(warrens.result.state, actorId, warrens.result.events),
      };
    },
  });

  registerDungeonBattlePackHooks({
    packId: "warrens",
    finishBossBattle: finishActiveWarrensBossBattle,
    prepareBattleCatalog: (d, spawns, catalog) =>
      prepareWormSquashBattleCatalog(d, spawns, catalog) ??
      prepareRingleadersBattleCatalog(d, spawns, catalog) ??
      prepareCarrionInfestationBattleCatalog(d, spawns, catalog) ??
      prepareBaitThemOutBattleCatalog(d, spawns, catalog),
    patchDungeonOnBattleFinish: (context) => ({
      ...recordWormSquashKill(context),
      ...recordBaitThemOutKill(context),
    }),
    checkMonsterLevelAllowance: (d, spawn, card) => {
      const version = d.monsterPool?.warrensSourceVersion;
      const instances =
        version === "level-two-v1"
          ? WARRENS_LEVEL_TWO_MONSTER_INSTANCES
          : WARRENS_LEVEL_ONE_MONSTER_INSTANCES;
      if (
        !warrensPackSelected(d.contentPacks) ||
        d.monsterPool?.location !== "warrens" ||
        version === undefined ||
        !instances.some(
          (instance) =>
            instance.instanceId === spawn.instanceId &&
            instance.cardId === card.id &&
            instance.edge === spawn.edge &&
            instance.stanceSlots === spawn.stanceSlots,
        )
      )
        return null;
      return version === "level-two-v1"
        ? { kind: "local", expectedLevel: 2, higherApproved: true }
        : { kind: "local", expectedLevel: 1, higherApproved: false };
    },
    selectRoomTile: (d, roomCard, tileId) => {
      const warrensCard = warrensRoomCardFromUnknown(roomCard);
      if (!warrensCard || !warrensPackSelected(d?.contentPacks)) return null;
      const selected = selectWarrensRoomTile(warrensCard, tileId);
      return selected.status === "matched"
        ? {
            status: "matched",
            packId: "warrens",
            tile: selected.tile,
            deployment: selected.deployment,
          }
        : { status: "unmatched" };
    },
    configureBattleSetup: (d, battleSetup, tile) => {
      const warrensTile = tile as WarrensRoomTile;
      const enabled = warrensBattleCreationEnabled(d, warrensTile);
      return applyANewBreedConditionImmunity(
        d,
        applyWarrensBattleSetup(battleSetup, warrensTile, enabled, d),
      );
    },
  });
}

export { WARRENS_BOSS_IDENTITIES, WARRENS_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { WarrensBossIdentity } from "./catalog";
