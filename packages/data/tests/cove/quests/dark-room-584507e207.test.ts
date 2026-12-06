import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import additions from "../../../dictionary/print-icon-additions.json";
import { printIcon, printSourceIcon } from "../../../src/shared/print-icons";
import { COVE_QUEST_TOKEN_HASH } from "../../../src/cove/quests/quest-cards";
import { parseCoveQuestDistributionLines } from "../../../src/cove/quests/quest-cards-parse.build";

const DARK_MERGE_TARGET = printSourceIcon(
  "extension/weald/raw/quest.json:quest:weald:p001:front:7",
);
const COVE_DARK_HASH = printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:10");

describe("Cove 任务暗房图标（Kyries 2026-12-03）", () => {
  it("词典保留印刷指纹并记录同义目标", () => {
    const row = additions.find((icon) => icon.iconId === COVE_DARK_HASH);
    expect(row).toBeDefined();
    expect(row!.rank).toBe(1233);
    expect(row!.key).toBe("room_type");
    expect(row!.meaning_en).toBe("Dark Room");
    expect(row!.notes).toContain(`merged_into=${DARK_MERGE_TARGET}`);
    expect(row!.notes).toContain(printIcon("room_type", 388));
    expect(row!.notes).toContain("不并入");
    expect(row!.iconId).not.toBe(DARK_MERGE_TARGET);
    expect(row!.notes).not.toContain("不入典");
    expect(row!.notes).not.toContain("展开进");
  });

  it("两种同义图标在任务底栏都映射为 dark", () => {
    expect(COVE_QUEST_TOKEN_HASH[COVE_DARK_HASH]).toBe("dark");
    expect(COVE_QUEST_TOKEN_HASH[DARK_MERGE_TARGET]).toBe("dark");
  });

  it("p001 底栏合计 8，含 dark×1", () => {
    const normalized = JSON.parse(
      readFileSync(
        new URL("../../../normalized/extension/cove/quest_cards.json", import.meta.url),
        "utf8",
      ),
    ) as {
      cards: {
        id: string;
        printedLines: string[];
        distribution: { counts: { kind: string; count: number }[] };
      }[];
    };
    const p001 = normalized.cards.find((c) => c.id === "quest:cove:p001")!;
    const xp = p001.printedLines.indexOf("XP");
    const footer = p001.printedLines.slice(xp + 1);
    expect(footer.some((line) => line.includes(`{icon:${COVE_DARK_HASH}}`))).toBe(true);
    expect(footer.some((line) => line.includes(`{icon:${DARK_MERGE_TARGET}}`))).toBe(false);

    const parsed = parseCoveQuestDistributionLines(footer);
    const total = parsed.reduce((sum, entry) => sum + entry.count, 0);
    expect(total).toBe(8);
    expect(parsed).toContainEqual({ kind: "dark", count: 1 });
    expect(p001.distribution.counts).toEqual(parsed);
  });
});
