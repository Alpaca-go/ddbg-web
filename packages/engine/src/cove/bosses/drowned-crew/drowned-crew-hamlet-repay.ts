import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { readActiveBossThreatScript } from "../../../core/bosses/threat-passive-runtime";
import { runBossHook } from "../../../core/bosses/hooks";

export function drownedCrewRepayGoldDelta(d: DungeonState): number {
  const script = readActiveBossThreatScript(d);
  if (!script) return 0;
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  });
  if (passive.status !== "ok" || passive.effect !== "hamletServiceGoldDelta") return 0;
  return passive.goldDelta;
}
