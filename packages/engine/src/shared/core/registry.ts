import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { packEnabled } from "../../../../data/src/shared/content-packs";
import { ensureCoreBossScriptsRegistered } from "../../core/bosses/boss-scripts";
import { registerWealdBosses, registerWealdPackHooks } from "../../weald";
import { registerWarrensBosses } from "../../warrens";
import { registerCoveBosses, registerCovePackHooks } from "../../cove";

/**
 * 登记各扩展包在 `shared/` 中使用的战斗/移动钩子。
 * 钩子实现本身仍须按状态检查对应扩展机制是否生效；注册表只缓存函数，不授予战役权限。
 */
export function ensurePackHooksRegistered(packs?: readonly ContentPackId[]) {
  if (packs === undefined || packEnabled(packs, "weald")) registerWealdPackHooks();
  if (packs === undefined || packEnabled(packs, "cove")) registerCovePackHooks();
}

/** 注册表是代码缓存，不能充当战役权限；每个状态仍须检查 contentPacks。 */
export function ensureCampaignBossScriptsRegistered(packs?: readonly ContentPackId[]) {
  ensurePackHooksRegistered(packs);
  ensureCoreBossScriptsRegistered();
  if (packEnabled(packs, "weald")) registerWealdBosses();
  if (packEnabled(packs, "warrens")) registerWarrensBosses();
  if (packEnabled(packs, "cove")) registerCoveBosses();
}
