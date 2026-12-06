import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { COVE_UNCLEAN_BY_QUEST } from "./runtime-quest-flags";

export const uncleanWatersQuest = {
  id: "quest:cove:p004",
  name: "Unclean Waters",
  level: 1 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  coveUncleanWaters: COVE_UNCLEAN_BY_QUEST["quest:cove:p004"],
  distribution: roomDistributionSchema.parse(
    coveQuestCards.cards.find((c) => c.id === "quest:cove:p004")!.distribution,
  ),
};
