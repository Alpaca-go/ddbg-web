import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const disruptionQuest = {
  id: "quest:p006",
  name: "Disruption II",
  /** QUEST p6: pick one of these set-aside rooms on each Objective entry. */
  setAsideRoomCardIds: ["room:ruins:04", "room:ruins:08"] as const,
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p006")!.distribution,
  ),
} as const;
