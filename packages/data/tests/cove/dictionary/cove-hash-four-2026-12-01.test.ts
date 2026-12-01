import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import additions from "../../../dictionary/print-icon-additions.json";
import { printIcon, printSourceIcon } from "../../../src/shared/print-icons";
import { COVE_QUEST_FOOTER_OVERLAP_TO_CANONICAL, COVE_QUEST_TOKEN_HASH } from "../../../src/cove/quests/quest-cards";
import { parseCoveQuestDistributionLines } from "../../../src/cove/quests/quest-cards.build";

const byId = new Map(additions.map((row) => [row.iconId, row]));

const overlapB3 = printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:10");
const decorB4 = printIcon("decor", 1094);
const decorB6 = printIcon("decor", 1095);
const lairB5 = printSourceIcon("extension/cove/raw/quest.json:quest:cove:p002:front:8");
const wealdLairRef = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p003:front:10");

describe("Cove 四枚 hash（2026-12-01 代批）", () => {
  it("B4/B6 在 additions 中为 decor 数量角标，不是 room_type", () => {
    for (const id of [decorB4, decorB6] as const) {
      const row = byId.get(id);
      expect(row, id).toBeDefined();
      expect(row!.kind).toBe("decor");
      expect(row!.key).toBe("decor");
      expect(row!.notes).toMatch(/merged_into/);
    }
  });

  it("B3 不在词典；重叠仅映射 canonical dark", () => {
    expect(byId.has(overlapB3)).toBe(false);
    const darkHash = Object.entries(COVE_QUEST_TOKEN_HASH).find(([, k]) => k === "dark")![0];
    expect(COVE_QUEST_FOOTER_OVERLAP_TO_CANONICAL[overlapB3]).toBe(darkHash);
    const counts = parseCoveQuestDistributionLines([
      `{icon:${overlapB3}} {icon:${printIcon("decor", 262)}} 1`,
    ]);
    expect(counts).toEqual([{ kind: "dark", count: 1 }]);
  });

  it("B5 独立 iconId、kind=lair，hash ≠ Weald 对照巢穴", () => {
    const row = byId.get(lairB5);
    expect(row).toBeDefined();
    expect(lairB5).not.toBe(wealdLairRef);
    expect(row!.meaning_en).toBe("Lair Room");
    expect(row!.key).toBe("room_type");
    expect(row!.notes).toContain(wealdLairRef);
    expect(COVE_QUEST_TOKEN_HASH[lairB5]).toBe("lair");
    const counts = parseCoveQuestDistributionLines([`{icon:${lairB5}} 2`]);
    expect(counts).toEqual([{ kind: "lair", count: 2 }]);
  });

  it("handoff 与审阅稿四枚一致", () => {
    const handoff = JSON.parse(
      readFileSync(
        new URL("../../../../../docs/handoffs/cove-icon-decisions-confirmed-2026-12-01-four-hash.json", import.meta.url),
        "utf8",
      ),
    ) as { exclude_from_dictionary: { iconId: string }[]; approved: { iconId: string }[] };
    expect(handoff.exclude_from_dictionary[0]!.iconId).toBe(overlapB3);
    expect(
      handoff.approved.map((e) => e.iconId).sort((a, b) => a.localeCompare(b)),
    ).toEqual([decorB4, decorB6, lairB5].sort((a, b) => a.localeCompare(b)));
  });
});