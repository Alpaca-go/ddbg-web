import type { GameState } from "@ddbg/engine";
import { formatProvisionInventoryLine } from "../../shared/choice-display-label";

/** 侦察面板共用的剩余补给汇总行。 */
export function provisionTallyLine(d: NonNullable<GameState["dungeon"]>): string {
  const tallies = new Map<string, number>();
  for (const p of d.explorationSetup!.provisions) {
    tallies.set(p.face, (tallies.get(p.face) ?? 0) + 1);
  }
  const parts = [...tallies.entries()].map(([face, count]) =>
    formatProvisionInventoryLine(face, count),
  );
  return parts.join(" · ") || "无";
}
