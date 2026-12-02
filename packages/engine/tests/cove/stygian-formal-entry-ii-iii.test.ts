import { expect, it } from "vitest";
import {
  basicQuests,
  FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS,
  isFormalCoveHigherEmbarkQuest,
} from "../../../data/src/core/quests/basic-quests";
import {
  formalCoveProductionEmbarkAllowed,
  formalCoveStygianProductionEmbarkAllowed,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../data/src/core/quests/quest-map-pairing";
import { createCampaignQuest } from "../../src/shared/hamlet/campaign-entry";
import { createQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../data/src/core/curios/curio";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";

const packs = ["core", "cove"] as const;
const sources = {
  ...coreQuestSources,
  cove: {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

it("Cove II/III Stygian 闸门与 Standard 隔离（p006–p015）", () => {
  for (const id of FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS) {
    expect(isFormalCoveHigherEmbarkQuest(id)).toBe(true);
    expect(formalCoveStygianProductionEmbarkAllowed("cove", id, [...packs])).toBe(true);
    expect(formalCoveProductionEmbarkAllowed("cove", id, [...packs])).toBe(false);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, [...packs], undefined, "stygian")).toBeNull();
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, [...packs], undefined, "standard")).toMatch(
      /R-272/,
    );
    expect(formalCoveStygianProductionEmbarkAllowed("cove", id, ["core"])).toBe(false);
  }
  expect(formalCoveStygianProductionEmbarkAllowed("cove", "quest:cove:p001", [...packs])).toBe(false);
  expect(sandboxExpeditionEmbarkBlockReason("cove", "quest:cove:p001", [...packs])).toBeNull();
});

it("createCampaignQuest：Stygian II 依赖 #868 登记 basicQuests", () => {
  const questId = "quest:cove:p008";
  type ListedQuest = (typeof basicQuests)[number];
  const registered = (basicQuests as readonly { id: string; level: number }[]).find(
    (q) => q.id === questId,
  );
  if (!registered) {
    expect(() =>
      createCampaignQuest(
        19,
        questId as ListedQuest["id"],
        "stygian",
        coreParty,
        sources,
        [...packs],
      ),
    ).toThrow();
    return;
  }
  const quest = registered as ListedQuest;
  const game = createCampaignQuest(19, quest.id, "stygian", coreParty, sources, [...packs]);
  expect(game.dungeon).toMatchObject({
    mode: "stygian",
    stygianRoomRules: "full",
    contentPacks: [...packs],
    gold: 0,
    campaignLevel: quest.level,
  });
  const start = {
    seed: 19,
    questId: quest.id,
    mode: "stygian" as const,
    contentPacks: [...packs],
    bossEdgeRooms: true,
    stygianRoomRules: "full" as const,
    party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  };
  const save = createQuestSave(start, [], game, sources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game.dungeon).toMatchObject({
    mode: "stygian",
    stygianRoomRules: "full",
    campaignLevel: quest.level,
  });
});