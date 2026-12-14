import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalSemanticKey } from "../../../src/shared/dictionary/icon-effects";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { loadIconDictionary } from "../../../src/shared/dictionary/load";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createIconLookup } from "../../../src/shared/icons";

const coveCurioRaw = rawFileSchema.parse(
  JSON.parse(
    readFileSync(
      new URL("../../../extract/extension/cove/raw/curio.json", import.meta.url),
      "utf8",
    ),
  ),
);
const curioIcon = (id: string, index: number) =>
  coveCurioRaw.cards.find((card) => card.id === id)!.faces.front.icons[index]!.iconId;
const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

/** Kyries 2026-12-02：Cove 奇物 14 枚 copy-key keep-hash（对照 handoff merge_into_existing_key）。 */
const COVE_CURIO_14: readonly (readonly [iconId: string, key: string])[] = [
  [curioIcon("curio:cove:p001", 3), "bleed"],
  [curioIcon("curio:cove:p004", 5), "bleed"],
  [curioIcon("curio:cove:p002", 3), "blight"],
  [curioIcon("curio:cove:p001", 4), "debuff"],
  [curioIcon("curio:cove:p010", 6), "debuff"],
  [curioIcon("curio:cove:p001", 6), "gold"],
  [curioIcon("curio:cove:p002", 5), "gold"],
  [curioIcon("curio:cove:p002", 2), "draw_negative_quirk"],
  [curioIcon("curio:cove:p003", 3), "draw_negative_quirk"],
  [curioIcon("curio:cove:p004", 3), "draw_negative_quirk"],
  [curioIcon("curio:cove:p005", 5), "draw_positive_quirk"],
  [curioIcon("curio:cove:p013", 5), "draw_positive_quirk"],
  [curioIcon("curio:cove:p004", 4), "disease"],
  [curioIcon("curio:cove:p006", 6), "draw_trinket"],
];

const dictionary = loadIconDictionary();
const lookup = createIconLookup(dictionary);
const byId = new Map(dictionary.icons.map((row) => [row.iconId, row]));

describe("Cove 奇物 14 枚 hash 词典（2026-12-02，copy-key keep-hash）", () => {
  it("14 枚各自 iconId、语义 key 与源词条一致，无 merged_into 字段", () => {
    for (const [iconId, key] of COVE_CURIO_14) {
      const row = byId.get(iconId);
      expect(row, iconId).toBeDefined();
      expect(row!.key).toBe(key);
      expect(row!.status).toBe("confirmed");
      expect(row).not.toHaveProperty("merged_into");
      expect(lookup.resolve(iconId).key).toBe(canonicalSemanticKey(key));
      expect(lookup.resolve(iconId).naming).toBe("confirmed");
    }
    expect(new Set(COVE_CURIO_14.map(([id]) => id)).size).toBe(14);
  });

  it("已核准的疾病图标走 disease，不新建 draw_disease；金币条目不把面值写进 value_in_glyph", () => {
    const disease = byId.get(curioIcon("curio:cove:p004", 4))!;
    expect(disease.key).toBe("disease");
    expect(disease.kind).toBe("disease");
    expect(dictionary.icons.some((row) => row.key === "draw_disease")).toBe(false);
    for (const id of [curioIcon("curio:cove:p001", 6), curioIcon("curio:cove:p002", 5)] as const) {
      expect(byId.get(id)!.key).toBe("gold");
      expect(byId.get(id)!.value_in_glyph).toBe(false);
    }
  });

  it("rank 984–997 与表 B 可解析，哈希不等于同 key 的 v1.8 主指纹", () => {
    const ranks = COVE_CURIO_14.map(([iconId]) => byId.get(iconId)!.rank).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: 14 }, (_, i) => 984 + i));
    expect(glyphByRank(986)).toBe(curioIcon("curio:cove:p001", 3));
    expect(glyphByRank(989)).toBe(curioIcon("curio:cove:p004", 4));
    const bleedCanonical = dictionary.icons.find(
      (row) => row.key === "bleed" && row.rank === 106,
    )!.iconId;
    expect(bleedCanonical).not.toBe(curioIcon("curio:cove:p001", 3));
  });
});
