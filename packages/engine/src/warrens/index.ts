import { approvedWarrensCombatCard } from "./monsters/monster-sources";
import {
  experimentDepositGoal,
  trackExperimentDepositWounds,
} from "./rooms/warrens-04-experiment-deposit-battle";
import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { registerDungeonBattlePackHooks } from "../shared/core/dungeon-battle-pack-hooks";
import type { WarrensRoomTile } from "../../../data/src/warrens/tiles/room-tile-geometry";
import { ensureSwinePrinceIBossScriptRegistered } from "./bosses/swine-prince/swine-prince-i";
import { ensureHigherSwinePrinceBossScriptsRegistered } from "./bosses/swine-prince/swine-prince-higher";
import { ensureHigherFleshBossScriptsRegistered } from "./bosses/flesh/flesh-higher";
import { ensureFleshIBossScriptRegistered } from "./bosses/flesh/flesh-i";
import { finishActiveWarrensBossBattle } from "./bosses/boss-deploy";
import { ensureVvulfIBossScriptRegistered } from "./bosses/vvulf/vvulf-i";
import { ensureHigherVvulfBossScriptsRegistered } from "./bosses/vvulf/vvulf-higher";
import {
  applyFleshIOneBodyBattleStart,
  applySwinePrinceIWilburBattleStart,
  applyVvulfBrigandThreat,
  chainSwinePrinceAfterWilburRiposte,
  clearVvulfCompanions,
  continueVvulfGetThem,
  expandSwinePrinceInitiativeDeck,
  expandVvulfInitiative,
  moveOtherFleshPartsAtTurnEnd,
  recordSwinePrinceTurn,
  recordVvulfTurn,
  settleFleshIOneBodyCasualties,
  swinePrinceActionQuotaReached,
  usesFleshIRoomSetup,
  usesSwinePrinceRoomSetup,
  vvulfActionQuotaReached,
} from "./bosses/encounter";
import {
  applyWarrensBattleSetup,
  warrensBattleCreationEnabled,
} from "./battle/dungeon-battle-setup";
import { warrensMechanicsActive, warrensPackSelected } from "./mechanics";
import { selectWarrensRoomTile, warrensRoomCardFromUnknown } from "./tiles/room-tile-selection";
import type { MonsterSkillResolvedEvent } from "../shared/core/command";
import {
  adjustWarrensMonsterSkillHealthEffects,
  readWarrensWeaponryRule,
  applyWarrensFoulThroneBattleStart,
  applyWarrensInfectedWeaponryBleed,
  applyWarrensSewageOrWater,
  applyWarrensBossRoomEntry,
  beginMonsterTurnWarrensRottenFood,
} from "./rooms/room-effects-runtime";
import { resolveWarrensRoomTurnEnd } from "./rooms/encounter";
import { readWarrensLocalMonsterPoolThrough } from "./monsters/monster-pool";
import { prepareWormSquashBattleCatalog, recordWormSquashKill } from "./quests/p004-worm-squash";
import {
  prepareRingleadersBattleCatalog,
  ringleadersSkiverDefeated,
} from "./quests/p006-ringleaders";
import {
  prepareCarrionInfestationBattleCatalog,
  carrionInfestationOnlyMaggotsRemain,
  replaceCarrionInfestationCasualties,
} from "./quests/p007-carrion-infestation";
import {
  prepareBaitThemOutBattleCatalog,
  recordBaitThemOutKill,
} from "./quests/p008-bait-them-out";
import {
  activateDrumsOfDoom,
  drumsOfDoomLair,
  drumsOfDoomSpawn,
  startDrumsOfDoom,
  transferDrumsOfDoomGuard,
} from "./quests/p015-drums-of-doom";
import { applyInfightingInitiative } from "./quests/p014-infighting";
import { alphaSwineLair, alphaSwineSpawn } from "./quests/p012-alpha-swine";
import { applyANewBreedConditionImmunity } from "./quests/p010-a-new-breed";

export function registerWarrensBosses() {
  ensureSwinePrinceIBossScriptRegistered();
  ensureHigherSwinePrinceBossScriptsRegistered();
  ensureFleshIBossScriptRegistered();
  ensureHigherFleshBossScriptsRegistered();
  ensureVvulfIBossScriptRegistered();
  ensureHigherVvulfBossScriptsRegistered();
}

export function registerWarrensPackHooks(): void {
  registerBattlePackHooks({
    packId: "warrens",
    monsterMovementGoal: experimentDepositGoal,
    trackWounds: trackExperimentDepositWounds,
    afterEntityShuffled: (state, entityId, path) =>
      applyWarrensSewageOrWater(state, entityId, true, path),
    afterHeroEnteredAreas: applyWarrensBossRoomEntry,
    adjustMonsterSkillHealthEffects: adjustWarrensMonsterSkillHealthEffects,
    afterMonsterSkillRecorded: (before, result, actorId, skillSlot, targetMode) => {
      const weaponry = readWarrensWeaponryRule(before.dungeon);
      const applies = (r: MonsterSkillResolvedEvent["resolution"]) =>
        !weaponry || r.damageDealt !== null;
      if (skillSlot < 0 || before.dungeon?.warrensGameplayRules) return result;
      const resolved = result.events.find((e) =>
        targetMode === "multiple"
          ? e.type === "monsterSkillTargetsResolved"
          : e.type === "monsterSkillResolved",
      );
      const resolutions =
        resolved?.type === "monsterSkillTargetsResolved"
          ? resolved.resolutions
          : resolved?.type === "monsterSkillResolved"
            ? [resolved.resolution]
            : [];
      const targetIds = resolutions.filter(applies).map((r) => r.targetId);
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
    objectiveVictoryMessage: (state) => {
      if (ringleadersSkiverDefeated(state)) return "Swine Skiver 已击杀，战斗胜利";
      if (carrionInfestationOnlyMaggotsRemain(state)) return "只剩 Maggot，目标房已占领";
      return undefined;
    },
    afterMonsterAttackWounds: chainSwinePrinceAfterWilburRiposte,
    beforeMonsterSkillConditions: continueVvulfGetThem,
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
      applyVvulfBrigandThreat(
        startDrumsOfDoom(applyInfightingInitiative(applyWarrensFoulThroneBattleStart(state))),
        state.battle?.entities.flatMap(({ side, dead, monsterCardId }) =>
          side === "monster" && !dead && monsterCardId ? [monsterCardId] : [],
        ) ?? [],
      ),
    beforeRemoveCasualties: (result, ids) =>
      transferDrumsOfDoomGuard(replaceCarrionInfestationCasualties(result, ids), ids),
    clearCompanionCasualties: (result, ids) => {
      const flesh = settleFleshIOneBodyCasualties(result, ids);
      const vvulf = clearVvulfCompanions(flesh.result, flesh.ids);
      const battle = vvulf.result.state.battle;
      if (!battle) return vvulf;
      const swinePrinceIds = new Set([
        "monster_large:warrens:p005",
        "monster_large:warrens:p006",
        "monster_large:warrens:p007",
      ]);
      const defeatedPrince = battle.entities.find(
        (e) =>
          e.side === "monster" &&
          e.dead &&
          vvulf.ids.includes(e.id) &&
          e.monsterCardId &&
          swinePrinceIds.has(e.monsterCardId),
      );
      if (!defeatedPrince) return vvulf;
      const companions = battle.entities.filter(
        (e) => e.side === "monster" && !e.dead && e.id !== defeatedPrince.id,
      );
      if (!companions.length) return vvulf;
      const removedIds = companions.map((e) => e.id);
      return {
        ids: [...vvulf.ids, ...removedIds],
        result: {
          ...vvulf.result,
          state: {
            ...vvulf.result.state,
            battle: {
              ...battle,
              entities: battle.entities.map((e) =>
                removedIds.includes(e.id) ? { ...e, dead: true } : e,
              ),
            },
          },
          events: [
            ...vvulf.result.events,
            {
              type: "dungeonUpdated" as const,
              message: "Swine Prince 被击败，立即移除 Wilbur",
            },
          ],
        },
      };
    },
    onTurnStartAfterStatus: (result, actorId) => {
      const drums = activateDrumsOfDoom(result, actorId);
      return drums.state.dungeon?.monsterPool?.warrensSourceVersion !== undefined
        ? (beginMonsterTurnWarrensRottenFood(drums, actorId) ?? drums)
        : drums;
    },
    // 只有旧版 Warrens 战斗保留原结算。返回非空结果会截断通用阵亡、眩晕及空锅跳过处理。
    beforeFinishTurnStart: (result, { actorId }) =>
      !warrensMechanicsActive(result.state) ||
      usesFleshIRoomSetup(result.state) ||
      usesSwinePrinceRoomSetup(result.state) ||
      result.state.dungeon?.monsterPool?.warrensSourceVersion !== undefined
        ? null
        : (beginMonsterTurnWarrensRottenFood(result, actorId) ?? result),
    onFinishTurnEarly: (state, actorId, events, warrensAuraResolved) => {
      const warrens = resolveWarrensRoomTurnEnd(state, actorId, events, warrensAuraResolved);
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
      prepareBaitThemOutBattleCatalog(d, spawns, catalog) ??
      (alphaSwineLair(d) || drumsOfDoomLair(d)
        ? {
            cards: catalog.map((card) =>
              spawns.some(({ cardId }) => cardId === card.id) &&
              (card.id === alphaSwineSpawn.cardId || card.id === drumsOfDoomSpawn.cardId)
                ? approvedWarrensCombatCard(card.id)
                : card,
            ),
            allowsForced: () => false,
          }
        : null),
    patchDungeonOnBattleFinish: (context) => ({
      ...recordWormSquashKill(context),
      ...recordBaitThemOutKill(context),
    }),
    checkMonsterLevelAllowance: (d, spawn, card) => {
      if (
        drumsOfDoomLair(d) &&
        spawn.instanceId === drumsOfDoomSpawn.instanceId &&
        card.id === drumsOfDoomSpawn.cardId &&
        spawn.edge === drumsOfDoomSpawn.edge &&
        spawn.stanceSlots === drumsOfDoomSpawn.stanceSlots
      )
        return { kind: "local", expectedLevel: 1, higherApproved: false };
      if (
        alphaSwineLair(d) &&
        spawn.instanceId === alphaSwineSpawn.instanceId &&
        card.id === alphaSwineSpawn.cardId &&
        spawn.edge === alphaSwineSpawn.edge &&
        spawn.stanceSlots === alphaSwineSpawn.stanceSlots
      )
        return { kind: "local", expectedLevel: 2, higherApproved: true };
      const local = readWarrensLocalMonsterPoolThrough(d.monsterPool?.warrensSourceVersion);
      if (!warrensPackSelected(d.contentPacks) || d.monsterPool?.location !== "warrens" || !local)
        return null;
      const matched = local.cards.find(
        (instance) =>
          instance.instanceId === spawn.instanceId &&
          instance.cardId === card.id &&
          instance.edge === spawn.edge &&
          instance.stanceSlots === spawn.stanceSlots,
      );
      if (!matched) return null;
      return { kind: "local", expectedLevel: matched.level, higherApproved: matched.level > 1 };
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
