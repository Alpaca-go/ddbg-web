import {
  vvulfIIContent,
  vvulfIIIContent,
  VVULF_II_ATTACKS,
  VVULF_III_ATTACKS,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { VVULF_II_SCRIPT_ID, VVULF_III_SCRIPT_ID } from "./script-ids";
import { buildVvulfBossScript, buildVvulfCombatCatalog } from "./vvulf-shared";

export function buildVvulfIICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIIContent.faces[0], VVULF_II_ATTACKS);
}

export function buildVvulfIIICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIIIContent.faces[0], VVULF_III_ATTACKS);
}

export const vvulfIIBossScript = buildVvulfBossScript(
  VVULF_II_SCRIPT_ID,
  "Brigand Vvulf II",
  vvulfIIContent,
);

export const vvulfIIIBossScript = buildVvulfBossScript(
  VVULF_III_SCRIPT_ID,
  "Brigand Vvulf III",
  vvulfIIIContent,
);

export function ensureHigherVvulfBossScriptsRegistered(): void {
  for (const script of [vvulfIIBossScript, vvulfIIIBossScript]) {
    if (!getBossScript(script.id)) registerBossScript(script);
  }
}
