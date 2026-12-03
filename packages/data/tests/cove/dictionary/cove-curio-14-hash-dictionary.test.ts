import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadIconDictionary } from "../../../src/shared/dictionary/load";
import { createIconLookup } from "../../../src/shared/icons";
import { printIcon } from "../../../src/shared/print-icons";

/** Kyries 2026-12-02：Cove 奇物 14 枚 copy-key keep-hash（对照 handoff merge_into_existing_key）。 */
const COVE_CURIO_14: readonly (readonly [iconId: string, key: string])[] = [
  ["eebbb64c26", "bleed"],
  ["fd239b3b43", "bleed"],
  ["d05cfb9165", "blight"],
  ["604a7d83ac", "debuff"],
  ["8585fa8523", "debuff"],
  ["011ae63e02", "gold"],
  ["bbe8342098", "gold"],
  ["188b149a77", "draw_negative_quirk"],
  ["bc4c4c71d2", "draw_negative_quirk"],
  ["51ee2324e3", "draw_negative_quirk"],
  ["4fbd5890e2", "draw_positive_quirk"],
  ["4bfe02849b", "draw_positive_quirk"],
  ["1951b03736", "disease"],
  ["780a0a8ba6", "draw_trinket"],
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
      expect(lookup.resolve(iconId).key).toBe(key);
      expect(lookup.resolve(iconId).naming).toBe("confirmed");
    }
    expect(new Set(COVE_CURIO_14.map(([id]) => id)).size).toBe(14);
  });

  it("1951b03736 走 disease，不新建 draw_disease；金币条目不把面值写进 value_in_glyph", () => {
    const disease = byId.get("1951b03736")!;
    expect(disease.key).toBe("disease");
    expect(disease.kind).toBe("disease");
    expect(dictionary.icons.some((row) => row.key === "draw_disease")).toBe(false);
    for (const id of ["011ae63e02", "bbe8342098"] as const) {
      expect(byId.get(id)!.key).toBe("gold");
      expect(byId.get(id)!.value_in_glyph).toBe(false);
    }
  });

  it("rank 984–997 与 printIcon 可解析，哈希不等于同 key 的 v1.8 主指纹", () => {
    const ranks = COVE_CURIO_14.map(([iconId]) => byId.get(iconId)!.rank).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: 14 }, (_, i) => 984 + i));
    expect(printIcon("bleed", 986)).toBe("eebbb64c26");
    expect(printIcon("disease", 989)).toBe("1951b03736");
    const bleedCanonical = dictionary.icons.find(
      (row) => row.key === "bleed" && row.rank === 106,
    )!.iconId;
    expect(bleedCanonical).not.toBe("eebbb64c26");
  });

  it("handoff 表与 14 枚一致", () => {
    const handoff = JSON.parse(
      readFileSync(
        new URL(
          "../../../../../docs/handoffs/cove-icon-decisions-confirmed-2026-12-02-curio-14-hash.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { approved: { iconId: string; key: string }[] };
    expect(
      handoff.approved.map((e) => [e.iconId, e.key] as const).sort((a, b) => a[0].localeCompare(b[0])),
    ).toEqual([...COVE_CURIO_14].sort((a, b) => a[0].localeCompare(b[0])));
  });
});