import type { DungeonState } from "../../shared/dungeon/dungeon";
import { ensurePounderIBossScriptRegistered } from "./pounder/pounder-i";
import { ensureShriekerIBossScriptRegistered } from "./shrieker/shrieker-i";
import { ensureShriekerHigherScriptsRegistered } from "./shrieker/shrieker-higher";
import { ensurePounderHigherScriptsRegistered } from "./pounder/pounder-higher";
import { ensureHagIBossScriptRegistered } from "./hag/hag-i";
import { ensureHagHigherScriptsRegistered } from "./hag/hag-higher-scripts";

export type WealdBossRules = Pick<
  DungeonState,
  "pounderDungeonThreats" | "pounderBossBattles" | "shriekerBossBattles"
>;

export function registerWealdBosses(rules?: WealdBossRules) {
  // I 级战役有独立的历史开关。恢复另一线程的脚本时沿用本局记录，仅勾选地点不能解锁。
  if (rules?.pounderDungeonThreats || rules?.pounderBossBattles)
    ensurePounderIBossScriptRegistered();
  if (rules?.shriekerBossBattles) ensureShriekerIBossScriptRegistered();
  ensureShriekerHigherScriptsRegistered();
  ensureHagIBossScriptRegistered();
  ensureHagHigherScriptsRegistered();
  ensurePounderHigherScriptsRegistered();
}
