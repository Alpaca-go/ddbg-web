import { ensureSirenIBossScriptRegistered } from "./bosses/siren/siren-i";
import { ensureSirenHigherScriptsRegistered } from "./bosses/siren/siren-higher";
import { ensureShamblerIBossScriptRegistered } from "./bosses/shambler/shambler-i";
import { ensureShamblerHigherScriptsRegistered } from "./bosses/shambler/shambler-higher";
export function registerCoveBosses() {
  ensureSirenIBossScriptRegistered();
  ensureSirenHigherScriptsRegistered();
  ensureShamblerIBossScriptRegistered();
  ensureShamblerHigherScriptsRegistered();
}
export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { CoveBossIdentity } from "./catalog";
