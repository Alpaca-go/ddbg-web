import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { registerDungeonBattlePackHooks } from "../shared/core/dungeon-battle-pack-hooks";
import type { CoveRoomTileGeometry } from "../../../data/src/cove/tiles/room-tile-geometry";
import { applyCoveBattleSetup, coveBattleCreationEnabled } from "./battle/dungeon-battle-setup";
import { finishActiveCoveBossBattle } from "./bosses/boss-deploy";
import { covePackSelected } from "./mechanics";
import { isCoveLocalBattleMonster, prepareCoveForcedBattleCatalog } from "./quests/forced-monsters";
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
    checkMonsterLevelAllowance: (d, spawn, card) =>
      isCoveLocalBattleMonster(d, spawn, card.id)
        ? {
            kind: "local",
            expectedLevel: d.monsterPool!.coveMonsterLevel ?? 1,
            higherApproved: true,
          }
        : null,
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
    patchDungeonOnBattleFinish: ({ dungeon: d, activeCardId, roomKind }) =>
      coveConsumeSetAsideAfterEncounter(d, activeCardId, roomKind) ?? {},
  });
}

export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
