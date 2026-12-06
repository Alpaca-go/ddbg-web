import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { hamletServiceGoldDeltaFromActiveBossThreat } from "../../../core/bosses/threat-passive-runtime";

export function drownedCrewRepayGoldDelta(d: DungeonState): number {
  return hamletServiceGoldDeltaFromActiveBossThreat(d);
}
