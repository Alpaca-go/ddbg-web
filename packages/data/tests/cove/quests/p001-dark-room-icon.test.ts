import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import additions from "../../../dictionary/print-icon-additions.json";
import { resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { roomTokenKindOfGlyph } from "../../../src/shared/quests/quest-footer-icons";
import { parseCoveQuestDistributionLines } from "../../../src/cove/quests/quest-cards-parse.build";

const readRaw = (file: string) =>
  rawFileSchema.parse(
    JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")),
  );

const wealdRaw = readRaw("extract/extension/weald/raw/quest.json");
const coveRaw = readRaw("extract/extension/cove/raw/quest.json");
const DARK_MERGE_TARGET = wealdRaw.cards.find((c) => c.id === "quest:weald:p001")!.faces.front
  .icons[7]!.iconId;
const COVE_DARK_HASH = coveRaw.cards.find((c) => c.id === "quest:cove:p001")!.faces.front.icons[10]!
  .iconId;

describe("Cove 任务暗房图标（Kyries 2026-12-03）", () => {
  it("历史追加表保留印刷指纹，表 B 归入独立表 A 语义 room_dark", () => {
    const row = additions.find((icon) => icon.iconId === COVE_DARK_HASH);
    expect(row).toBeDefined();
    expect(row!.rank).toBe(1233);
    expect(row!.meaning_en).toBe("Dark Room");
    expect(row!.notes).toContain(`merged_into=${DARK_MERGE_TARGET}`);
    expect(row!.iconId).not.toBe(DARK_MERGE_TARGET);
    expect(resolveGlyphEffect(COVE_DARK_HASH)).toMatchObject({
      kind: "semantic",
      effect: { key: "room_dark" },
    });
    expect(resolveGlyphEffect(DARK_MERGE_TARGET)).toMatchObject({
      kind: "semantic",
      effect: { key: "room_dark" },
    });
  });

  it("两种同义图标经表 B → 表 A 都映射为 dark", () => {
    expect(roomTokenKindOfGlyph(COVE_DARK_HASH)).toBe("dark");
    expect(roomTokenKindOfGlyph(DARK_MERGE_TARGET)).toBe("dark");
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
    expect(footer.some((line) => line.includes("{room_dark}"))).toBe(true);
    expect(footer.some((line) => /\{icon:[0-9a-f]{10}\}/.test(line))).toBe(false);

    const rawLines = coveRaw.cards
      .find((c) => c.id === "quest:cove:p001")!
      .faces.front.lines.map((line) => line.text);
    const rawFooter = rawLines.slice(rawLines.indexOf("XP") + 1);
    expect(rawFooter.some((line) => line.includes(`{icon:${COVE_DARK_HASH}}`))).toBe(true);
    expect(rawFooter.some((line) => line.includes(`{icon:${DARK_MERGE_TARGET}}`))).toBe(false);

    const parsed = parseCoveQuestDistributionLines(rawFooter);
    const total = parsed.reduce((sum, entry) => sum + entry.count, 0);
    expect(total).toBe(8);
    expect(parsed).toContainEqual({ kind: "dark", count: 1 });
    expect(p001.distribution.counts).toEqual(parsed);
  });
});
