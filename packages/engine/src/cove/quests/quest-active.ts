import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";

export function coveQuestActive(
  d: Pick<DungeonState, "contentPacks" | "questDistribution">,
  questId: string,
): boolean {
  if (!covePackSelected(d.contentPacks)) return false;
  return readBasicQuest(d.questDistribution)?.id === questId;
}

export function coveQuestFieldActive<K extends string>(
  d: Pick<DungeonState, "contentPacks" | "questDistribution">,
  field: K,
): boolean {
  if (!covePackSelected(d.contentPacks)) return false;
  const quest = readBasicQuest(d.questDistribution);
  return !!quest && field in quest;
}
