import type {
  BossThreatPassiveDungeonResult,
  BossThreatPassiveHamletResult,
} from "../../../core/bosses/types";
import type { CoveDrownedCrewContent } from "../../../../../data/src/cove/bosses/drowned-crew/drowned-crew";

type DrownedThreats = Pick<CoveDrownedCrewContent["abilities"], "combatCardId" | "threats">;

export function drownedCrewThreatPassiveDungeon(
  abilities: DrownedThreats,
): BossThreatPassiveDungeonResult {
  const { dungeon } = abilities.threats;
  return {
    status: "stub",
    message: `${dungeon.name}：地牢侧 Shanties 被动未全接（${dungeon.mode}；${dungeon.buffTurns ?? "?"}t buff）。`,
    hold: "R11 / Cove Shanties 图标语义",
  };
}

export function drownedCrewThreatPassiveHamlet(
  abilities: DrownedThreats,
): BossThreatPassiveHamletResult {
  const hamlet = abilities.threats.hamlet;
  return {
    status: "stub",
    message: `${hamlet.name}：Building services cost +${hamlet.goldDelta} gold（Repay 系列）。`,
    hold: "R11·R32 / Repay 金币 key",
  };
}

export function drownedCrewAnchormanSummonStances(): readonly ["ranged", "support"] {
  return ["ranged", "support"];
}
