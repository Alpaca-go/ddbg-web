import { needsInitialImminentThreat } from "@ddbg/engine";
import type { DungeonState } from "@ddbg/engine";

/** New Ruins campaigns only. Existing provision rolls and returning campaigns retain their logs. */
export function needsInitialThreat(d: DungeonState): boolean {
  return needsInitialImminentThreat(d);
}
