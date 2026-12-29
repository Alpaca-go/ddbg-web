import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { packEnabled } from "../../../../data/src/shared/content-packs";
import { ensureCoreBossScriptsRegistered } from "../../core/bosses/boss-scripts";
import { registerWealdBosses, type WealdBossRules } from "../../weald/bosses/register";
import { registerWarrensBosses } from "../../warrens/bosses/register";
import { registerCoveBosses } from "../../cove/bosses/register";

/** 注册表是代码缓存，不能充当战役权限；每个状态仍须检查 contentPacks。 */
export function ensureBossScriptsForPacks(
  packs?: readonly ContentPackId[],
  rules?: WealdBossRules,
) {
  ensureCoreBossScriptsRegistered();
  if (packEnabled(packs, "weald")) registerWealdBosses(rules);
  if (packEnabled(packs, "warrens")) registerWarrensBosses();
  if (packEnabled(packs, "cove")) registerCoveBosses();
}
