import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { cardContentPack } from "../../../src/shared/content-packs";
import {
  matchesQuestCounts,
  questsForCampaignLevel,
  questsForContentPacks,
} from "../../../src/shared/quests/basic-quests";
import {
  ROOM_TOKEN_KIND_BY_ICON_KEY,
  lineHasRoomTokenIcon,
} from "../../../src/shared/quests/quest-footer-icons";
import {
  wealdQuestCardSchema,
  wealdQuestCardsSchema,
  wealdDistributionMatchesRegistry,
} from "../../../src/weald/quests/quest-cards";
import {
  buildWealdLevelOneQuestCards,
  parseWealdQuestDistributionLines,
} from "../../../src/weald/quests/quest-cards.build";
import { loadNormalizedWealdLevelOneQuestCards } from "../../../src/weald/write";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

const raw = rawFileSchema.parse(read("extract/extension/weald/raw/quest.json"));
const built = loadNormalizedWealdLevelOneQuestCards();

describe("Weald I 级五张任务规范化", () => {
  it("重建结果与提交的 quest_cards.json 一致", () => {
    expect(
      wealdQuestCardsSchema.parse(read("normalized/extension/weald/quest_cards.json")),
    ).toEqual(built);
    expect(buildWealdLevelOneQuestCards(raw)).toEqual(built);
  });

  it("单卡拒绝印刷页与任务 ID 漂移，也拒绝引用其他任务的分布", () => {
    const card = built.cards[0]!;
    const other = built.cards[1]!;
    expect(wealdQuestCardSchema.safeParse({ ...card, rulesVerified: false }).success).toBe(false);
    expect(wealdQuestCardSchema.safeParse({ ...card, id: other.id }).success).toBe(false);
    expect(
      wealdQuestCardSchema.safeParse({ ...card, distribution: other.distribution }).success,
    ).toBe(false);
  });

  it("表 A 房间类型语义覆盖五张已裁定组合", () => {
    for (const kind of new Set(Object.values(ROOM_TOKEN_KIND_BY_ICON_KEY))) {
      expect(built.cards.some((c) => c.distribution.counts.some((row) => row.kind === kind))).toBe(
        ["lair", "treasure", "objective", "empty", "dark", "curio", "trap"].includes(kind),
      );
    }
    const p004 = built.cards.find((c) => c.id === "quest:weald:p004")!;
    expect(p004.distribution.counts.map((c) => c.kind).sort()).toEqual(["dark", "lair", "trap"]);
    expect(wealdDistributionMatchesRegistry(p004.distribution, p004.distribution)).toBe(true);
  });

  it("raw 卡底行解析与登记分布一致", () => {
    for (const card of built.cards) {
      const rawCard = raw.cards.find((c) => c.id === card.id)!;
      const lines = rawCard.faces.front.lines.map((l) => l.text);
      const distLines = lines.filter((l) => lineHasRoomTokenIcon(l));
      expect(
        matchesQuestCounts(parseWealdQuestDistributionLines(distLines), card.distribution.counts),
      ).toBe(true);
    }
  });

  it("未选 Weald 包时不进村庄 I 级任务池", () => {
    const coreOnly = questsForContentPacks(1, ["core"]);
    expect(coreOnly.every((q) => cardContentPack(q) === "core")).toBe(true);
    expect(coreOnly.map((q) => q.id)).not.toContain("quest:weald:p001");
    const withWeald = questsForContentPacks(1, ["core", "weald"]).map((q) => q.id);
    expect(withWeald).not.toContain("quest:weald:p001");
    expect(questsForCampaignLevel(1)).toHaveLength(5);
  });
});
