import { formalWarrensLevelThreeQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";

export function warrensLevelThreeQuestActive(d: DungeonState | undefined, questId: string) {
  return (
    d?.campaignLevel === 3 &&
    d.contentPacks?.includes("warrens") === true &&
    d.questDistribution?.questId === questId &&
    formalWarrensLevelThreeQuestIds(d.warrensLevelThreeQuests).some((id) => id === questId)
  );
}

export function warrensLevelThreeLair(d: DungeonState | undefined, questId: string) {
  return (
    d !== undefined &&
    warrensLevelThreeQuestActive(d, questId) &&
    d.rooms.some(({ id, kind }) => id === d.position && kind === "lair")
  );
}
