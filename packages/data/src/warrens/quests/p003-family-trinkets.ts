import familyTrinkets from "../../../normalized/extension/warrens/family_trinkets_distribution.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const familyTrinketsQuest = {
  id: "quest:warrens:p003",
  name: "Family Trinkets",
  level: 1 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse(familyTrinkets),
} as const;
