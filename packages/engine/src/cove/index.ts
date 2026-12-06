import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { ensureSirenIBossScriptRegistered } from "./bosses/siren/siren-i";
import { ensureSirenHigherScriptsRegistered } from "./bosses/siren/siren-higher";
import { ensureShamblerIBossScriptRegistered } from "./bosses/shambler/shambler-i";
import { ensureShamblerHigherScriptsRegistered } from "./bosses/shambler/shambler-higher";
import { ensureDrownedCrewIBossScriptRegistered } from "./bosses/drowned-crew/drowned-crew-i";
import { ensureDrownedCrewHigherScriptsRegistered } from "./bosses/drowned-crew/drowned-crew-higher";
import { readCoveSelfShuffleExemptionCardId } from "./bosses/encounter";
import { resolveCoveMonsterSkillTriggers } from "./bosses/monster-action";
import {
  afterCoveMonsterPositioned,
  coveCircleOfProtectionMoveRefusal,
} from "./rooms/battle-circle-of-protection";
import { applyCoveSharpStones } from "./rooms/battle-sharp-stones";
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
}

export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
