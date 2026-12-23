import type { DungeonState } from "./dungeon";

/** 只在完整效果之间使用补给，允许探索选路线后掷骰前及探索骰逐颗结算间隙。 */
export function dungeonProvisionWindow(d: DungeonState): boolean {
  const explorationInterDie =
    d.phase === "awaitingHazards" &&
    !!d.exploration &&
    (!d.exploration.rolls ? !d.pending : !!d.pending?.id.startsWith("dungeon-die:"));
  return (
    !d.conditions?.incomingQuirk &&
    !d.trinkets?.incoming &&
    (explorationInterDie ||
      (!d.pending &&
        (d.phase === "ready" ||
          (d.phase === "returningToHamlet" && d.hamletReturn?.phase === "provisions") ||
          (d.phase === "awaitingCurio" && !!d.curio?.active))))
  );
}
