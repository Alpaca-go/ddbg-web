import { ensureSirenIBossScriptRegistered } from "./bosses/siren/siren-i";
import { ensureSirenHigherScriptsRegistered } from "./bosses/siren/siren-higher";
import { ensureShamblerIBossScriptRegistered } from "./bosses/shambler/shambler-i";
import { ensureShamblerHigherScriptsRegistered } from "./bosses/shambler/shambler-higher";
import { ensureDrownedCrewIBossScriptRegistered } from "./bosses/drowned-crew/drowned-crew-i";
import { ensureDrownedCrewHigherScriptsRegistered } from "./bosses/drowned-crew/drowned-crew-higher";
export function registerCoveBosses() {
  ensureSirenIBossScriptRegistered();
  ensureSirenHigherScriptsRegistered();
  ensureShamblerIBossScriptRegistered();
  ensureShamblerHigherScriptsRegistered();
  ensureDrownedCrewIBossScriptRegistered();
  ensureDrownedCrewHigherScriptsRegistered();
}
export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
