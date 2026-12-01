import type { DungeonState } from "../../shared/dungeon/dungeon";
import { coveQuestActive } from "./cove-quest-active";

/** p014：每间目标房至多 1 个 idol（整趟最多 3）。 */
export function coveShipwreckIdolLimitMet(
  d: DungeonState,
  roomId: string,
): boolean {
  if (!coveQuestActive(d, "quest:cove:p014")) return false;
  return (d.coveShipwreckIdolsByRoom ?? {})[roomId] === true;
}

export function recordCoveShipwreckIdol(d: DungeonState, roomId: string): DungeonState {
  return {
    ...d,
    coveShipwreckIdolsByRoom: { ...(d.coveShipwreckIdolsByRoom ?? {}), [roomId]: true },
    coveShipwreckIdolCount: (d.coveShipwreckIdolCount ?? 0) + 1,
  };
}

export function coveShipwreckSearchingRollGrantsIdol(roll: number, roomId: string, d: DungeonState): boolean {
  if (!coveQuestActive(d, "quest:cove:p014")) return false;
  if (coveShipwreckIdolLimitMet(d, roomId)) return false;
  return roll >= 4 && roll <= 8;
}