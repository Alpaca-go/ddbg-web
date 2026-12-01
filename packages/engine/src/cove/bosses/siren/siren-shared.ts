import type {
  BossThreatPassiveDungeonOk,
  BossThreatPassiveDungeonResult,
  BossThreatPassiveHamletOk,
  BossThreatPassiveHamletResult,
} from "../../../core/bosses/types";
import type { CoveSirenContent } from "../../../../../data/src/cove/bosses/siren/siren";

type SirenAbilitiesThreat = Pick<CoveSirenContent["abilities"], "combatCardId" | "threats">;

export function sirenPelagicSummonStance(): "support" {
  return "support";
}

export const SIREN_SONG_OF_DESIRE_RED_STAR_AREA_ID = "H" as const;

export function sirenThreatPassiveDungeon(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveDungeonResult {
  const { dungeon } = abilities.threats;
  const combatCardId = abilities.combatCardId;
  const rulesRef = ["R11", "spec:§2.3", combatCardId] as const;
  if (dungeon.mode === "scoutTorchDrop" && dungeon.torchDrop) {
    return {
      status: "ok",
      effect: "scoutTorchDropOnScout",
      torchDrop: dungeon.torchDrop,
      sourceAbilityCardId: combatCardId,
      rulesRef,
    } satisfies BossThreatPassiveDungeonOk;
  }
  if (dungeon.mode === "explorationBlankReroll") {
    return {
      status: "ok",
      effect: "explorationBlankFaceRerollOnce",
      sourceAbilityCardId: combatCardId,
      rulesRef,
    } satisfies BossThreatPassiveDungeonOk;
  }
  return {
    status: "stub",
    message: `${dungeon.name}（R-048）`,
    hold: "R11",
  };
}

export function sirenThreatPassiveHamlet(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveHamletResult {
  const hamlet = abilities.threats.hamlet;
  return {
    status: "ok",
    effect: "luringTunesPrepDayVisit",
    prepDaysAffected: hamlet.prepDaysAffected,
    randomHeroOnly: hamlet.randomHeroOnly,
    sourceAbilityCardId: abilities.combatCardId,
    rulesRef: ["R11", "R32", abilities.combatCardId],
  } satisfies BossThreatPassiveHamletOk;
}

export function sirenThreatPassiveDungeonOkForTest(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveDungeonOk | null {
  const passive = sirenThreatPassiveDungeon(abilities);
  return passive.status === "ok" ? passive : null;
}

export function sirenThreatPassiveHamletOkForTest(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveHamletOk | null {
  const passive = sirenThreatPassiveHamlet(abilities);
  return passive.status === "ok" ? passive : null;
}