import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const testTheWatersQuest = {
  id: "quest:cove:p001",
  name: "Test the Waters",
  level: 1 as const,
  xpKind: "objective" as const,
  /** 印刷 1 XP / 2 samples；按伤口计数在引擎分支结算。 */
  roomsPerXp: 2,
  maxSamples: 6,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:08"] as const,
  coveReturnSetAsideAfterObjective: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestCards.cards.find((c) => c.id === "quest:cove:p001")!.distribution,
  ),
};

/** 任务卡上的伤口标记代表水样，同一间房可取多份。 */
export function coveSampleXpFromWounds(
  count: number,
  samplesPerXp = testTheWatersQuest.roomsPerXp,
) {
  return Math.floor(Math.min(count, testTheWatersQuest.maxSamples) / samplesPerXp);
}
