import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { packEnabled } from "../../../../data/src/shared/content-packs";
import type { WealdBossRules } from "../../weald/bosses/register";
import { ensureBossScriptsForPacks } from "./boss-registration";
import { registerWealdPackHooks } from "../../weald";
import { registerWarrensPackHooks } from "../../warrens";
import { registerCovePackHooks } from "../../cove";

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

/** 公共入口同时登记战斗钩子。仅解析首领身份时无需加载战斗流程。 */
export function ensureCampaignBossScriptsRegistered(
  packs?: readonly ContentPackId[],
  rules?: WealdBossRules,
) {
  ensurePackHooksRegistered(packs);
  ensureBossScriptsForPacks(packs, rules);
}
