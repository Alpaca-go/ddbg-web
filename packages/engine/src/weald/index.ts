import { registerBattlePackHooks } from "../shared/core/pack-hooks";
import { ensureShriekerHigherScriptsRegistered } from "./bosses/shrieker/shrieker-higher";
import { ensurePounderHigherScriptsRegistered } from "./bosses/pounder/pounder-higher";
import { ensureHagIBossScriptRegistered } from "./bosses/hag/hag-i";
import { ensureHagHigherScriptsRegistered } from "./bosses/hag/hag-higher";
import { shriekerINestAllowsEntry } from "./bosses/shrieker/shrieker-i-nest";
import { isPounderMatchmanAction } from "./bosses/pounder/pounder-i-turn";

export function registerWealdBosses() {
  ensureShriekerHigherScriptsRegistered();
  ensureHagIBossScriptRegistered();
  ensureHagHigherScriptsRegistered();
  ensurePounderHigherScriptsRegistered();
}

export function registerWealdPackHooks(): void {
  registerBattlePackHooks({
    packId: "weald",
    allowsAreaEntry: (entities, actor, destination) =>
      shriekerINestAllowsEntry(entities, actor, destination)
        ? { allowed: true }
        : { allowed: false, reason: "Nest 在场时只有 Shrieker 可进入其区域" },
    isMonsterAlliedTargetAction: isPounderMatchmanAction,
  });
}

export { WEALD_BOSS_IDENTITIES, WEALD_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { WealdBossIdentity } from "./catalog";
