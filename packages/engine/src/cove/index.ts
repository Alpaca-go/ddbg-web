import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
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
} from "./rooms/battle-circle-of-protection";
import { beginHeroTurnCoveDeepPool } from "./rooms/battle-deep-pool";
import { withCoveEchoAfterBattleUpdate } from "./rooms/battle-echo";
import { endRoundCoveSeaRites } from "./rooms/battle-sea-rites";
import { applyCoveSharpStones } from "./rooms/battle-sharp-stones";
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
    onHeroTurnStart: beginHeroTurnCoveDeepPool,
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
}

export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
