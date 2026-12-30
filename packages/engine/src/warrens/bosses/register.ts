import { ensureSwinePrinceIBossScriptRegistered } from "./swine-prince/swine-prince-i";
import { ensureHigherSwinePrinceBossScriptsRegistered } from "./swine-prince/swine-prince-higher";
import { ensureHigherFleshBossScriptsRegistered } from "./flesh/flesh-higher";
import { ensureFleshIBossScriptRegistered } from "./flesh/flesh-i";
import { ensureVvulfIBossScriptRegistered } from "./vvulf/vvulf-i";
import { ensureHigherVvulfBossScriptsRegistered } from "./vvulf/vvulf-higher";

export function registerWarrensBosses() {
  ensureSwinePrinceIBossScriptRegistered();
  ensureHigherSwinePrinceBossScriptsRegistered();
  ensureFleshIBossScriptRegistered();
  ensureHigherFleshBossScriptsRegistered();
  ensureVvulfIBossScriptRegistered();
  ensureHigherVvulfBossScriptsRegistered();
}
