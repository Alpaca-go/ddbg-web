import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";

export function readCoveCurioAlwaysGuarded(d: DungeonState): { readonly level: 1 | 2 | 3 } | null {
  if (!covePackSelected(d.contentPacks)) return null;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("curioRoomsAlwaysGuarded" in quest) || quest.curioRoomsAlwaysGuarded !== true)
    return null;
  const level = d.explorationSetup?.dungeonLevel ?? quest.level;
  if (level !== 1 && level !== 2 && level !== 3) return null;
  return { level };
}

export function coveCurioNegativeEffectsOnly(d: DungeonState): boolean {
  if (!covePackSelected(d.contentPacks)) return false;
  const quest = readBasicQuest(d.questDistribution);
  return !!quest && "coveCurioNegativeEffectsOnly" in quest;
}

/**
 * p010 / p011：清奇物房后只结算负面；未知行按 Q-60 整卡挂起，不结前缀。
 * 返回 true 表示应拒绝正面／前缀结算。
 */
export function shouldHoldCoveCurioResolution(
  d: DungeonState,
  curioCardKnownNegative: boolean,
): boolean {
  if (!coveCurioNegativeEffectsOnly(d)) return false;
  return !curioCardKnownNegative;
}
