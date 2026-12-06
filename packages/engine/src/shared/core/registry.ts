import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { packEnabled } from "../../../../data/src/shared/content-packs";
import { ensureCoreBossScriptsRegistered } from "../../core/bosses/boss-scripts";
import { registerWealdBosses, registerWealdPackHooks } from "../../weald";
import { registerWarrensBosses, registerWarrensPackHooks } from "../../warrens";
import { registerCoveBosses, registerCovePackHooks } from "../../cove";

const registeredHookPacks = new Set<ContentPackId>();

/**
 * 登记各扩展包在 `shared/` 中使用的战斗/遭遇/移动钩子。
 * 钩子实现本身仍须按状态检查对应扩展机制是否生效；注册表只缓存函数，不授予战役权限。
 */
export function ensurePackHooksRegistered(packs?: readonly ContentPackId[]) {
  if ((packs === undefined || packEnabled(packs, "weald")) && !registeredHookPacks.has("weald")) {
    registerWealdPackHooks();
    registeredHookPacks.add("weald");
  }
  if ((packs === undefined || packEnabled(packs, "cove")) && !registeredHookPacks.has("cove")) {
    registerCovePackHooks();
    registeredHookPacks.add("cove");
  }
  if (
    (packs === undefined || packEnabled(packs, "warrens")) &&
    !registeredHookPacks.has("warrens")
  ) {
    registerWarrensPackHooks();
    registeredHookPacks.add("warrens");
  }
}

/** 注册表是代码缓存，不能充当战役权限；每个状态仍须检查 contentPacks。 */
export function ensureCampaignBossScriptsRegistered(packs?: readonly ContentPackId[]) {
  ensurePackHooksRegistered(packs);
  ensureCoreBossScriptsRegistered();
  if (packEnabled(packs, "weald")) registerWealdBosses();
  if (packEnabled(packs, "warrens")) registerWarrensBosses();
  if (packEnabled(packs, "cove")) registerCoveBosses();
}
