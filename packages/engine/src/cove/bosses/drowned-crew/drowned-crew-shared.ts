import type {
  BossThreatPassiveDungeonOk,
  BossThreatPassiveDungeonResult,
  BossThreatPassiveHamletOk,
  BossThreatPassiveHamletResult,
} from "../../../core/bosses/types";
import type { CoveDrownedCrewContent } from "../../../../../data/src/cove/bosses/drowned-crew/drowned-crew";

type DrownedThreats = Pick<CoveDrownedCrewContent["abilities"], "combatCardId" | "threats">;

export function drownedCrewThreatPassiveDungeon(
  abilities: DrownedThreats,
): BossThreatPassiveDungeonResult {
  const { dungeon } = abilities.threats;
  const combatCardId = abilities.combatCardId;
  const rulesRef = ["R11", "spec:§2.3", combatCardId] as const;
  if (dungeon.mode === "merryShanties") {
    return {
      status: "ok",
      effect: "merryShantiesBuffOnBattleStart",
      buffTurns: dungeon.buffTurns ?? 0,
      sourceAbilityCardId: combatCardId,
      rulesRef,
    } satisfies BossThreatPassiveDungeonOk;
  }
  if (dungeon.mode === "hauntedShanties") {
    return {
      status: "ok",
      effect: "hauntedShantiesGuardOnSpawn",
      guardTurns: dungeon.buffTurns ?? 0,
      sourceAbilityCardId: combatCardId,
      rulesRef,
    } satisfies BossThreatPassiveDungeonOk;
  }
  if (dungeon.mode === "eldritchShanties") {
    return {
      status: "ok",
      effect: "eldritchShantiesProtectionOnSpawn",
      protectionTurns: dungeon.buffTurns ?? 0,
      sourceAbilityCardId: combatCardId,
      rulesRef,
    } satisfies BossThreatPassiveDungeonOk;
  }
  return {
    status: "stub",
    message: `${dungeon.name}：地牢侧 Shanties 被动未识别（${dungeon.mode}）。`,
    hold: "R11 / Cove Shanties",
  };
}

export function drownedCrewThreatPassiveHamlet(
  abilities: DrownedThreats,
): BossThreatPassiveHamletResult {
  const hamlet = abilities.threats.hamlet;
  return {
    status: "ok",
    effect: "hamletServiceGoldDelta",
    goldDelta: hamlet.goldDelta,
    sourceAbilityCardId: abilities.combatCardId,
    rulesRef: ["R11", "R32", abilities.combatCardId],
  } satisfies BossThreatPassiveHamletOk;
}

export function drownedCrewAnchormanSummonStances(): readonly ["ranged", "support"] {
  return ["ranged", "support"];
}