import { cardContentPack } from "../../../../data/src/shared/content-packs";
import { formalWarrensLevelTwoQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import { aNewBreedQuest } from "../../../../data/src/warrens/quests/p010-a-new-breed";
import type { BattleSetup } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";

export function applyANewBreedConditionImmunity(
  dungeon: DungeonState,
  setup: BattleSetup,
): BattleSetup {
  if (
    dungeon.questDistribution?.questId !== aNewBreedQuest.id ||
    dungeon.explorationSetup?.dungeonLevel !== aNewBreedQuest.level ||
    !formalWarrensLevelTwoQuestIds(dungeon.warrensLevelTwoQuests).some(
      (id) => id === aNewBreedQuest.id,
    ) ||
    !setup.monsters
  )
    return setup;
  return {
    ...setup,
    monsters: setup.monsters.map((card) =>
      cardContentPack(card) === aNewBreedQuest.expeditionRegion
        ? { ...card, immuneToTargetConditions: true }
        : card,
    ),
  };
}
