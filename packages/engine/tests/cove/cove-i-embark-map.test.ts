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
import { asQuestMapPairingQuest, basicQuests } from "../../../data/src/core/quests/basic-quests";
import { roomDistributionTokenTotal } from "../../../data/src/core/tiles/dungeon-layout";
import { rebuildLocationQuestDecks } from "../../src/shared/quest/location-quest-sources";
import type { MonsterPoolDeckState } from "../../src/shared/core/monster-pool-runtime";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import { COVE_APPROVED_ROOM_CARDS } from "../../src/cove/rooms/room-catalog";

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

describe("Cove I 级开图出征（整合分支）", () => {
  it("未选 Cove 包时不重建地点牌堆", () => {
    expect(() => rebuildLocationQuestDecks(coveSources, "cove", 1, ["core"])).toThrow(/Cove/);
  });

  it("core+cove 可登记怪物/奇物/房间牌堆", () => {
    const decks = rebuildLocationQuestDecks(coveSources, "cove", 1, packs);
    expect(decks.curios.filter((c) => c.id.startsWith("curio:cove:"))).toHaveLength(16);
    const pool = decks.monsterPool as MonsterPoolDeckState;
    expect(pool.location).toBe("cove");
    expect(pool.coveInstances).toHaveLength(17);
    expect(COVE_APPROVED_ROOM_CARDS).toHaveLength(9);
  });

  it("p003 底栏共 8 枚（empty×3 含灰色角标读法）可沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p003")!;
    expect(quest.distribution.counts.find((c) => c.kind === "empty")?.count).toBe(3);
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 17)).not.toThrow();
    const game = createCoreDungeonQuest(
      17,
      "quest:cove:p003",
      "radiant",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    expect(game.dungeon!.phase).toBe("awaitingProvisions");
    expect(game.dungeon!.rooms).toHaveLength(8);
  });

  it("p005 底栏共 8 枚可过 QuestMap 校验并沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p005")!;
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 42)).not.toThrow();
    const game = createCoreDungeonQuest(
      99,
      "quest:cove:p005",
      "radiant",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    const d = game.dungeon!;
    expect(d.roomCards!.cards.every((c) => c.id.startsWith("room:cove:"))).toBe(true);
    expect(d.monsterPool!.location).toBe("cove");
    expect(d.rooms).toHaveLength(8);
    expect(d.phase).toBe("awaitingProvisions");
  });

  it("p001：B3 重叠展开 dark 后底栏共 8 枚可沙盒开图", () => {
    const quest = basicQuests.find((q) => q.id === "quest:cove:p001")!;
    expect(quest.distribution.counts.find((c) => c.kind === "dark")?.count).toBe(1);
    expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
    expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
    expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 11)).not.toThrow();
  });

  it("p002/p004：B5 lair 入 counts 后底栏共 8 枚可沙盒开图", () => {
    for (const id of ["quest:cove:p002", "quest:cove:p004"] as const) {
      const quest = basicQuests.find((q) => q.id === id)!;
      expect(quest.distribution.counts.find((c) => c.kind === "lair")?.count).toBeGreaterThan(0);
      expect(roomDistributionTokenTotal(quest.distribution)).toBe(8);
      expect(sandboxExpeditionEmbarkBlockReason("cove", quest.id, packs)).toBeNull();
      expect(() => pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), 17)).not.toThrow();
    }
  });
});
