import { describe, expect, it } from "vitest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../data/src/core/curios/curio";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";
import {
  pickEmbarkQuestMapLayout,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../data/src/core/quests/quest-map-pairing";
import {
  asQuestMapPairingQuest,
  basicQuests,
  FORMAL_COVE_HIGHER_TASK_QUEST_IDS,
  sandboxEmbarkQuestsForPacks,
} from "../../../data/src/core/quests/basic-quests";
import { roomDistributionTokenTotal } from "../../../data/src/core/tiles/dungeon-layout";
import { rebuildLocationQuestDecks } from "../../src/shared/quest/location-quest-sources";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../helpers/core-quest";

const packs = ["core", "cove"] as const;

const coveSources = {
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

describe("Cove II/III 出征开图（包隔离）", () => {
  it("未选 Cove 包时沙盒列表不含 II/III", () => {
    const ids = sandboxEmbarkQuestsForPacks(["core"]).map((q) => q.id);
    for (const questId of FORMAL_COVE_HIGHER_TASK_QUEST_IDS) {
      expect(ids).not.toContain(questId);
    }
  });

  it("core+cove 沙盒列表含十张 II/III", () => {
    const ids = new Set(sandboxEmbarkQuestsForPacks(packs).map((q) => q.id));
    for (const questId of FORMAL_COVE_HIGHER_TASK_QUEST_IDS) {
      expect(ids.has(questId)).toBe(true);
    }
  });

  it.each([
    "quest:cove:p006",
    "quest:cove:p007",
    "quest:cove:p010",
    "quest:cove:p011",
    "quest:cove:p012",
  ] as const)("底栏含待确认 lair hash、不足 8：%s 包隔离通过但开图被拒", (questId) => {
    expect(sandboxExpeditionEmbarkBlockReason("cove", questId, ["core"])).toMatch(/R-272/);
    const quest = basicQuests.find((q) => q.id === questId)!;
    expect(roomDistributionTokenTotal(quest.distribution)).toBeLessThan(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", questId, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 1)).toThrow(/QuestMap/);
    expect(() =>
      createCoreDungeonQuest(1, questId, "radiant", coreParty, coveSources, true, "full", packs),
    ).toThrow(/房间槽|代币|QuestMap/);
  });

  it.each(["quest:cove:p008", "quest:cove:p009", "quest:cove:p013", "quest:cove:p014", "quest:cove:p015"] as const)(
    "%s 底栏满 8 可沙盒开图",
    (questId) => {
      const quest = basicQuests.find((q) => q.id === questId)!;
      expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
      expect(sandboxExpeditionEmbarkBlockReason("cove", questId, packs)).toBeNull();
      expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 17)).not.toThrow();
      const game = createCoreDungeonQuest(
        17,
        questId,
        "radiant",
        coreParty,
        coveSources,
        true,
        "full",
        packs,
      );
      expect(game.dungeon!.phase).toBe("awaitingProvisions");
      expect(game.dungeon!.rooms).toHaveLength(8);
    },
  );

  it("II 级可重建 Cove 地点牌堆", () => {
    expect(() => rebuildLocationQuestDecks(coveSources, "cove", 2, packs)).not.toThrow();
  });
});