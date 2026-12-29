import { recordDeepHorrorsKills } from "./quests/quest-xp";
import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { registerDungeonBattlePackHooks } from "../shared/core/dungeon-battle-pack-hooks";
import type { CoveRoomTileGeometry } from "../../../data/src/cove/tiles/room-tile-geometry";
import { applyCoveBattleSetup, coveBattleCreationEnabled } from "./battle/dungeon-battle-setup";
import { finishActiveCoveBossBattle } from "./bosses/boss-deploy";
import { covePackSelected, rejectIfCoveZeroCapacityEndTurn } from "./mechanics";
import { isCoveLocalBattleMonster, prepareCoveForcedBattleCatalog } from "./quests/forced-monsters";
import { coveLocalMonsterInstancesThrough } from "./monsters/higher-monster-pool";
import { applyCoveQuestBattleAreaMarkers } from "./quests/quest-area-markers";
import { coveConsumeSetAsideAfterEncounter } from "./quests/set-aside";
import { coveRoomCardFromUnknown, selectCoveRoomTile } from "./tiles/room-tile-selection";
import { ensureSirenIBossScriptRegistered } from "./bosses/siren/siren-i";
import { ensureSirenHigherScriptsRegistered } from "./bosses/siren/siren-higher";
import { ensureShamblerIBossScriptRegistered } from "./bosses/shambler/shambler-i";
import { ensureShamblerHigherScriptsRegistered } from "./bosses/shambler/shambler-higher";
import { ensureDrownedCrewIBossScriptRegistered } from "./bosses/drowned-crew/drowned-crew-i";
import { ensureDrownedCrewHigherScriptsRegistered } from "./bosses/drowned-crew/drowned-crew-higher";
import {
  applyCoveBossBattleStart,
  applyCoveBossBattleStartAfterLoot,
  bumpSirenActionRoundCount,
  clearCoveBossRoundActions,
  coveBossActionQuotaReached,
  expandCoveBossInitiativeDeckSides,
  readCoveSelfShuffleExemptionCardId,
  recordCoveDrownedCrewTurn,
  resolveCoveEncounterMonsterSkill,
} from "./bosses/encounter";
import { resolveCoveMonsterSkillTriggers } from "./bosses/monster-action";
import { applyCoveUncleanWatersHeroKills } from "./quests/unclean-waters";
import {
  afterCoveMonsterPositioned,
  coveCircleOfProtectionMoveRefusal,
} from "./rooms/cove-01-eldritch-augmentation-battle";
import { beginHeroTurnCoveDeepPool } from "./rooms/cove-02-flooded-room-battle";
import { withCoveEchoAfterBattleUpdate } from "./rooms/cove-09-temple-of-the-deep-one-battle";
import { endRoundCoveSeaRites } from "./rooms/cove-08-sea-rites-battle";
import { applyCoveSharpStones } from "./rooms/cove-06-lairs-in-tunnels-sharp-stones-battle";
import { applyCoveRoomBattleStart, resolveCoveRoomTurnEnd } from "./rooms/encounter";
import { coveEffectiveHeroSpeed, coveEffectiveMonsterSpeed } from "./rooms/room-speed";

export function registerCoveBosses() {
  ensureSirenIBossScriptRegistered();
  ensureSirenHigherScriptsRegistered();
  ensureShamblerIBossScriptRegistered();
  ensureShamblerHigherScriptsRegistered();
  ensureDrownedCrewIBossScriptRegistered();
  ensureDrownedCrewHigherScriptsRegistered();
}

export function registerCovePackHooks(): void {
  registerBattlePackHooks({
    packId: "cove",
    modifyHeroSpeed: coveEffectiveHeroSpeed,
    modifyMonsterSpeed: coveEffectiveMonsterSpeed,
    refusesMonsterMoveEntry: coveCircleOfProtectionMoveRefusal,
    afterMonsterPositioned: afterCoveMonsterPositioned,
    selfShuffleExemptionCardId: readCoveSelfShuffleExemptionCardId,
    afterEntityShuffled: applyCoveSharpStones,
    afterMonsterSkillRecorded: resolveCoveMonsterSkillTriggers,
  });

  registerEncounterPackHooks({
    packId: "cove",
    expandInitiativeDeckSides: expandCoveBossInitiativeDeckSides,
    clearRoundTracking: (battle) => clearCoveBossRoundActions(battle),
    afterArmyBattleStart: applyCoveBossBattleStart,
    afterImpendingDoomBattleStart: applyCoveRoomBattleStart,
    afterLootBattleStart: (state, battle, command) =>
      applyCoveBossBattleStartAfterLoot(state, battle, command.coveShanties),
    onTurnStartAfterStatus: beginHeroTurnCoveDeepPool,
    onFinishTurnEarly: resolveCoveRoomTurnEnd,
    rejectFinishTurn: rejectIfCoveZeroCapacityEndTurn,
    clearCompanionCasualties: (result, ids) => {
      const battle = result.state.battle;
      if (!battle) return { result, ids };
      const coveBossIds = new Set([
        "monster_large:cove:p003",
        "monster_large:cove:p004",
        "monster_large:cove:p005",
        "monster_large:cove:p006",
        "monster_large:cove:p007",
        "monster_large:cove:p008",
        "monster_large:cove:p009",
        "monster_large:cove:p010",
        "monster_large:cove:p011",
      ]);
      const defeatedBoss = battle.entities.find(
        (e) =>
          e.side === "monster" &&
          e.dead &&
          ids.includes(e.id) &&
          e.monsterCardId &&
          coveBossIds.has(e.monsterCardId),
      );
      if (!defeatedBoss) return { result, ids };
      const companions = battle.entities.filter(
        (e) => e.side === "monster" && !e.dead && e.id !== defeatedBoss.id,
      );
      if (!companions.length) return { result, ids };
      const removedIds = companions.map((e) => e.id);
      return {
        ids: [...ids, ...removedIds],
        result: {
          ...result,
          state: {
            ...result.state,
            battle: {
              ...battle,
              entities: battle.entities.map((e) =>
                removedIds.includes(e.id) ? { ...e, dead: true } : e,
              ),
            },
          },
          events: [
            ...result.events,
            {
              type: "dungeonUpdated" as const,
              message: "Cove Boss 被击败，立即移除场上其余随从怪物",
            },
          ],
        },
      };
    },
    afterEndTurnAreaHeal: withCoveEchoAfterBattleUpdate,
    recordTurnActionCount: (state, actor) =>
      recordCoveDrownedCrewTurn(bumpSirenActionRoundCount(state, actor.id), actor),
    actionQuotaReached: coveBossActionQuotaReached,
    onRoundEnd: endRoundCoveSeaRites,
    afterHeroSkillPressure: (result, resolved, casualtyIds) => ({
      result:
        resolved.type === "heroSkillResolved"
          ? applyCoveUncleanWatersHeroKills(result, resolved.actorId, casualtyIds)
          : result,
    }),
    afterMonsterSkillTurn: resolveCoveEncounterMonsterSkill,
  });

  registerDungeonBattlePackHooks({
    packId: "cove",
    selectRoomTile: (d, roomCard, tileId) => {
      const coveCard = coveRoomCardFromUnknown(roomCard);
      if (!coveCard || !covePackSelected(d?.contentPacks)) return null;
      const selected = selectCoveRoomTile(coveCard, tileId);
      return selected.status === "matched"
        ? {
            status: "matched",
            packId: "cove",
            tile: selected.tile,
            deployment: selected.deployment,
          }
        : { status: "unmatched" };
    },
    prepareBattleCatalog: (d, spawns, catalogMonsters) => {
      const prepared = prepareCoveForcedBattleCatalog(d, spawns, catalogMonsters);
      return { cards: prepared.cards, allowsForced: prepared.allows };
    },
    checkMonsterLevelAllowance: (d, spawn, card) => {
      const coveLevel = d.monsterPool?.coveMonsterLevel ?? 1;
      const isLocal =
        isCoveLocalBattleMonster(d, spawn, card.id) ||
        (covePackSelected(d.contentPacks) &&
          d.monsterPool?.location === "cove" &&
          (coveLevel === 2 || coveLevel === 3) &&
          coveLocalMonsterInstancesThrough(coveLevel).some(
            (entry) =>
              entry.combatReady &&
              entry.instanceId === spawn.instanceId &&
              entry.cardId === card.id &&
              entry.stanceSlots === spawn.stanceSlots,
          ));
      if (!isLocal) return null;
      return {
        kind: "local",
        expectedLevel: card.level <= coveLevel ? card.level : coveLevel,
        higherApproved: true,
      };
    },
    configureBattleSetup: (d, battleSetup, tile) => {
      const coveTile = tile as CoveRoomTileGeometry;
      const enabled = coveBattleCreationEnabled(d, coveTile);
      return applyCoveBattleSetup(battleSetup, coveTile, enabled, d);
    },
    adjustCreatedBattle: (d, battle) => ({
      ...battle,
      areas: applyCoveQuestBattleAreaMarkers(d, battle.areas, d.roomCards?.active?.cardId),
    }),
    finishBossBattle: finishActiveCoveBossBattle,
    patchDungeonOnBattleFinish: ({ dungeon: d, battle, activeCardId, roomKind }) => ({
      ...coveConsumeSetAsideAfterEncounter(d, activeCardId, roomKind),
      ...recordDeepHorrorsKills(d, battle),
    }),
  });
}

export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
