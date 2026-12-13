import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";

export const fungalResearchQuest = {
  id: "quest:weald:p001",
  name: "Fungal Research",
  level: 1 as const,
  xpKind: "broughtBack" as const,
  roomsPerXp: 1,
  broughtBackSubject: "necroticFungus" as const,
  expeditionRegion: "weald" as const,
  setAsideRoomCardIds: ["room:weald:03", "room:weald:06", "room:weald:08"] as const,
  distribution: roomDistributionSchema.parse(
    wealdQuestCards.cards.find((c) => c.id === "quest:weald:p001")!.distribution,
  ),
} as const;
