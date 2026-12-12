import { alphaSwineQuest } from "../../../../data/src/warrens/quests/p012-alpha-swine";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { WARRENS_LEVEL_TWO_MONSTER_INSTANCES } from "../monsters/monster-pool";
import { warrensLevelThreeLair } from "./higher-lair";

export const alphaSwineSpawn = WARRENS_LEVEL_TWO_MONSTER_INSTANCES.find(
  ({ cardId }) => cardId === alphaSwineQuest.lairMonsterCardId,
)!;

export function alphaSwineLair(d: DungeonState | undefined) {
  return warrensLevelThreeLair(d, alphaSwineQuest.id);
}

export function alphaSwineCritBonus(d: DungeonState | undefined, cardId: string) {
  return alphaSwineLair(d) && cardId.includes(":warrens:") ? alphaSwineQuest.lairCritBonus : 0;
}
