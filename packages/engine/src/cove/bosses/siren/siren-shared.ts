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

/** 能力卡背面「Songs in the Dark」：scout / 探索被动；运行时尚未全接时以 stub 登记原文。 */
export function sirenThreatPassiveDungeon(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveDungeonResult {
  const { dungeon } = abilities.threats;
  if (dungeon.mode === "scoutTorchDrop" && dungeon.torchDrop) {
    return {
      status: "stub",
      message: `${dungeon.name}：When scouting, drop the torch by ${dungeon.torchDrop}.（R-048）`,
      hold: "R11 / scout 火把威胁",
    };
  }
  if (dungeon.mode === "explorationBlankReroll") {
    return {
      status: "stub",
      message: `${dungeon.name}：exploration 空白重掷一次。（R-048）`,
      hold: "R11 / 探索骰威胁",
    };
  }
  return {
    status: "stub",
    message: `${dungeon.name}（R-048）`,
    hold: "R11",
  };
}

/** 能力卡背面「Luring Tunes」：准备日建筑访问抽签。 */
export function sirenThreatPassiveHamlet(
  abilities: SirenAbilitiesThreat,
): BossThreatPassiveHamletResult {
  const hamlet = abilities.threats.hamlet;
  const scope = hamlet.randomHeroOnly
    ? "one randomly chosen Hero"
    : hamlet.prepDaysAffected > 1
      ? "Heroes"
      : "Heroes";
  return {
    status: "stub",
    message: `${hamlet.name}：prep day 建筑访问抽签（${scope}，${hamlet.prepDaysAffected} 天）。（R-048）`,
    hold: "R11·R32 / Luring Tunes",
  };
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
