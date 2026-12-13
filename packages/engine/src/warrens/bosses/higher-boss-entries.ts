import { fleshIIBossScript, fleshIIIBossScript } from "./flesh/flesh-higher";
import {
  swinePrinceIIBossScript,
  swinePrinceIIIBossScript,
} from "./swine-prince/swine-prince-higher";
import { vvulfIIBossScript, vvulfIIIBossScript } from "./vvulf/vvulf-higher";

/** Warrens II／III 级 Boss 入口目录（与 Weald / Cove higher-boss-entries 同形）。 */
export const WARRENS_HIGHER_BOSS_ENTRIES = [
  swinePrinceIIBossScript,
  swinePrinceIIIBossScript,
  fleshIIBossScript,
  fleshIIIBossScript,
  vvulfIIBossScript,
  vvulfIIIBossScript,
].map((script) => ({
  scriptId: script.id,
  ...script.combatEntry,
}));
