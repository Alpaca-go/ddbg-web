import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { COVE_UNCLEAN_BY_QUEST } from "./runtime-quest-flags";

export const uncleanWaters2Quest = {
  id: "quest:cove:p007",
  name: "Unclean Waters 2",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  coveUncleanWaters: COVE_UNCLEAN_BY_QUEST["quest:cove:p007"],
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p007")!.distribution,
  ),
};
