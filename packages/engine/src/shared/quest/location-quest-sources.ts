import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import type { ContentPackId } from "../core/content-packs";
import { sourcesForContentPacks } from "../core/content-packs";
import { rebuildCoreQuestDecks } from "./core-quest-decks";
import { rebuildCoveQuestDecks } from "../../cove/quests/quest-sources";
import { rebuildWealdQuestDecks } from "../../weald/quests/quest-sources";

export type { WealdQuestSources } from "../../weald/quests/quest-sources";

/** R9–R10：按地点分派；Weald 与 Cove 的牌堆重建各自留在包内。 */
export function rebuildLocationQuestDecks(
  sources: CoreQuestSources,
  location: "ruins" | "weald" | "cove",
  level: number,
  packs?: readonly ContentPackId[],
  version?: "weald-higher-v1" | "weald-tasks-v1",
) {
  const selected = packs === undefined ? sources : sourcesForContentPacks(sources, packs);
  if (location === "ruins") return rebuildCoreQuestDecks(selected);
  if (location === "cove") return rebuildCoveQuestDecks(selected, level, packs);
  return rebuildWealdQuestDecks(selected, level, packs, version);
}
