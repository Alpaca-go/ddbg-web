import { needsInitialImminentThreat } from "@ddbg/engine";
import type { DungeonState } from "@ddbg/engine";

/** Formal first expeditions use the engine's threat setup gate. */
export function needsInitialThreat(d: DungeonState): boolean {
  return needsInitialImminentThreat(d);
}
