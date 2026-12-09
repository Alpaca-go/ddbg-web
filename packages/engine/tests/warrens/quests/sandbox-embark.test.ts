import { describe, expect, it } from "vitest";
import {
  questsForCampaignLevel,
  questsForContentPacks,
  sandboxEmbarkQuestsForPacks,
} from "../../../../data/src/shared/quests/basic-quests";
import {
  pickEmbarkQuestMapLayout,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../../data/src/shared/quests/quest-map-pairing";
import {
  asQuestMapPairingQuest,
  basicQuests,
} from "../../../../data/src/shared/quests/basic-quests";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import {
  combatCardIdForPoolInstance,
  dungeonMonsterPoolThrough,
} from "../../../src/shared/core/monster-pool-runtime";
import { nextExpeditionLocationDecks } from "../../../src/shared/hamlet/hamlet-location-embark";
import { spawnMonsters } from "../../../src/shared/core/spawn";

const warrensSources = withWarrensQuestSources(coreQuestSources);
const packs = ["core", "warrens"] as const;

describe("Warrens I 级沙盒出征", () => {
  it("未选 Warrens 包时不可用", () => {
    expect(sandboxEmbarkQuestsForPacks(["core"]).map((q) => q.id)).not.toContain(
      "quest:warrens:p001",
    );
    expect(sandboxExpeditionEmbarkBlockReason("warrens", "quest:warrens:p001", ["core"])).toMatch(
      /Warrens/,
    );
  });

  it("选了包可读沙盒任务，村庄 I 级池仍不含 Warrens", () => {
    expect(sandboxEmbarkQuestsForPacks([...packs]).map((q) => q.id)).toContain(
      "quest:warrens:p001",
    );
    expect(questsForContentPacks(1, [...packs]).map((q) => q.id)).not.toContain(
      "quest:warrens:p001",
    );
    expect(questsForCampaignLevel(1).map((q) => q.id)).not.toContain("quest:warrens:p001");
    expect(
      sandboxExpeditionEmbarkBlockReason("warrens", "quest:warrens:p001", [...packs]),
    ).toBeNull();
  });

  it("createCoreDungeonQuest：仅通用怪物池、核心八槽 QuestMap", () => {
    const game = createCoreDungeonQuest(
      23,
      "quest:warrens:p001",
      "radiant",
      coreParty,
      warrensSources,
      true,
      "full",
      [...packs],
    );
    const d = game.dungeon!;
    expect(d.contentPacks).toEqual(["core", "warrens"]);
    expect(d.questDistribution?.questId).toBe("quest:warrens:p001");
    expect(d.monsterPool?.location).toBe("warrens");
    expect(
      dungeonMonsterPoolThrough(d.monsterPool!, 1).every((e) => !e.cardId.includes(":warrens:")),
    ).toBe(true);
    const expectedLayout = pickEmbarkQuestMapLayout(
      asQuestMapPairingQuest(basicQuests.find((q) => q.id === "quest:warrens:p001")!),
      23,
      0,
    );
    expect(d.layout.id).toBe(expectedLayout.id);
    expect(d.roomCards!.cards).toHaveLength(9);
  });
});

it("村庄 Warrens 出征来源将 15 张当地印刷卡与 31 张通用 I 级卡混池", () => {
  const game = createCoreDungeonQuest(
    23,
    "quest:p001",
    "radiant",
    coreParty,
    warrensSources,
    true,
    "full",
    [...packs],
  );
  const next = nextExpeditionLocationDecks(game.dungeon!, "quest:warrens:p001")!;
  const pool = next.monsterPool!;
  const cards = dungeonMonsterPoolThrough(pool, 1);
  const local = cards.filter((card) => card.cardId.includes(":warrens:"));
  const common = cards.filter((card) => !card.cardId.includes(":warrens:"));
  expect(local).toHaveLength(15);
  expect(common).toHaveLength(31);
  expect(new Set(cards.map((card) => card.instanceId)).size).toBe(cards.length);
  for (const card of local) {
    expect(combatCardIdForPoolInstance(pool, card.instanceId)).toBe(card.cardId);
    expect(
      next.battleCatalog!.monsters.find(({ id }) => id === card.cardId)?.verification.unverified,
    ).toBe(false);
  }
  const deployed = spawnMonsters([local[0]!, local[6]!, ...common], {
    aggressive: "a",
    defensive: "b",
    ranged: "c",
    support: "d",
  });
  expect(deployed).toMatchObject({
    type: "spawned",
    monsters: expect.arrayContaining([
      { ...local[0], stance: "aggressive", areaId: "a" },
      { ...local[6], stance: "support", areaId: "d" },
    ]),
  });
});
