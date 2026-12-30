import { ensureSirenIBossScriptRegistered } from "./siren/siren-i";
import { ensureSirenHigherScriptsRegistered } from "./siren/siren-higher";
import { ensureShamblerIBossScriptRegistered } from "./shambler/shambler-i";
import { ensureShamblerHigherScriptsRegistered } from "./shambler/shambler-higher";
import { ensureDrownedCrewIBossScriptRegistered } from "./drowned-crew/drowned-crew-i";
import { ensureDrownedCrewHigherScriptsRegistered } from "./drowned-crew/drowned-crew-higher";

export function registerCoveBosses() {
  ensureSirenIBossScriptRegistered();
  ensureSirenHigherScriptsRegistered();
  ensureShamblerIBossScriptRegistered();
  ensureShamblerHigherScriptsRegistered();
  ensureDrownedCrewIBossScriptRegistered();
  ensureDrownedCrewHigherScriptsRegistered();
}
