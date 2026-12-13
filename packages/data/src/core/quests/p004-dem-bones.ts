import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const demBonesQuest = {
  id: "quest:p004",
  name: "Dem Bones I",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 1,
  expeditionRegion: "ruins" as const,
  /** QUEST p4：开局旁置 room 7，目标房内使用 Tomb of Ancestor（规格书 §5.1）。 */
  setAsideRoomCardId: "room:ruins:07" as const,
  /** 任务卡 SPECIAL RULES：英雄须在区域内花费 2 行动拾取骨骸后目标房才算清理。 */
  objectiveRecoveryActions: 2 as const,
  objectiveRecoveryStepLabel: "拾取骨骸" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p004")!.distribution,
  ),
} as const;
