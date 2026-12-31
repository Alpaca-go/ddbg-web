import {
  createCampaignQuest,
  createCompactQuestSave,
  drawInitialQuestOffers,
  type QuestStart,
} from "@ddbg/engine";
import { taskSources } from "../../../src/dungeon-sandbox/task-sources";
import { replayQuest } from "../../../src/dungeon-sandbox/save/quest-replay";

const hellion = {
  heroStatId: "hero_stat:core:h02:p003:front",
  stance: "aggressive" as const,
  skillIds: ["hero_skill:core:h02:p025", "hero_skill:core:h02:p031", "hero_skill:core:h02:p022"],
};
const vestal = {
  heroStatId: "hero_stat:core:h05:p009:front",
  stance: "support" as const,
  skillIds: ["hero_skill:core:h05:p088", "hero_skill:core:h05:p094", "hero_skill:core:h05:p097"],
};
export const core: QuestStart = {
  seed: 15,
  mode: "radiant",
  contentPacks: ["core"],
  initialQuestDrawMode: "hamlet-quest-draw:ruins-two",
  questId: "quest:p001",
  bossEdgeRooms: true,
  party: [
    hellion,
    {
      heroStatId: "hero_stat:core:h01:p001:front",
      stance: "defensive",
      skillIds: [
        "hero_skill:core:h01:p001",
        "hero_skill:core:h01:p004",
        "hero_skill:core:h01:p016",
      ],
    },
    {
      heroStatId: "hero_stat:core:h04:p007:front",
      stance: "ranged",
      skillIds: [
        "hero_skill:core:h04:p064",
        "hero_skill:core:h04:p067",
        "hero_skill:core:h04:p073",
      ],
    },
    vestal,
  ],
};
export const mixed: QuestStart = {
  seed: 27,
  mode: "stygian",
  contentPacks: ["core", "weald", "warrens", "cove"],
  initialQuestDrawMode: "hamlet-quest-draw:split-weald-cove",
  questId: "quest:weald:p002",
  bossEdgeRooms: true,
  wealdHigherQuestOffers: "tasks-v1",
  party: [
    hellion,
    {
      heroStatId: "hero_stat:warrens:h14:p028:front",
      stance: "defensive",
      skillIds: [
        "hero_skill:warrens:h14:p274",
        "hero_skill:warrens:h14:p277",
        "hero_skill:warrens:h14:p289",
      ],
    },
    {
      heroStatId: "hero_stat:core:h07:p013:front",
      stance: "ranged",
      skillIds: [
        "hero_skill:core:h07:p127",
        "hero_skill:core:h07:p130",
        "hero_skill:core:h07:p139",
      ],
    },
    vestal,
  ],
};

export function openCampaign(s: QuestStart) {
  if (
    !drawInitialQuestOffers(s.seed, s.contentPacks!, s.initialQuestDrawMode!).offers.includes(
      s.questId,
    )
  )
    throw new Error("测试战役所选任务未出现在开局候选中");
  const game = createCampaignQuest(
    s.seed,
    s.questId,
    s.mode,
    s.party,
    taskSources,
    s.contentPacks,
    s.initialQuestDrawMode,
    s.wealdHigherQuestOffers,
  );
  const save = createCompactQuestSave(s, [], game, taskSources);
  const reply = replayQuest({ kind: "load", json: JSON.stringify(save) });
  if (reply.kind !== "load") throw new Error("开局存档无法读取");
  return reply.loaded;
}
