import { vvulfIContent } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import { VVULF_I_ATTACKS } from "../../../../../data/src/warrens/bosses/vvulf/vvulf-attacks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { VVULF_I_SCRIPT_ID } from "./script-ids";
import { buildVvulfBossScript, buildVvulfCombatCatalog } from "./vvulf-shared";

export function buildVvulfICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIContent.faces[0], VVULF_I_ATTACKS);
}

export const vvulfIBossScript = buildVvulfBossScript(
  VVULF_I_SCRIPT_ID,
  "Brigand Vvulf I",
  vvulfIContent,
);

export function ensureVvulfIBossScriptRegistered(): void {
  if (!getBossScript(vvulfIBossScript.id)) registerBossScript(vvulfIBossScript);
}
