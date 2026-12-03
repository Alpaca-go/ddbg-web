import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { iconEntrySchema } from "../../../src/shared/dictionary/schema";

const additionsPath = path.join(
  import.meta.dirname,
  "../../../dictionary/print-icon-additions.json",
);
const additions = iconEntrySchema.array().parse(JSON.parse(readFileSync(additionsPath, "utf8")));
const byIconId = new Map(additions.map((row) => [row.iconId, row]));

/** Kyries 2026-12-03：Cove 07 夹 t62u 15 枚 named merged_into（保留 iconId / rank / key）。 */
const NAMED_MERGED_INTO: Array<{
  label: string;
  iconId: string;
  rank: number;
  key: string;
  mergedInto: string;
}> = [
  { label: "E5", iconId: "15c2ee46f7", rank: 1212, key: "start_hero_defensive", mergedInto: "544755f56d" },
  { label: "E20", iconId: "641e8d049c", rank: 1213, key: "start_hero_defensive", mergedInto: "544755f56d" },
  { label: "E34", iconId: "b2e6abce4b", rank: 1214, key: "start_hero_defensive", mergedInto: "544755f56d" },
  { label: "E13", iconId: "4102a6197f", rank: 1215, key: "tool_provision", mergedInto: "58a22b11c6" },
  { label: "E14", iconId: "4a119d3e0a", rank: 1216, key: "dodge", mergedInto: "c3727c7056" },
  { label: "E43", iconId: "c8ab800643", rank: 1217, key: "stun", mergedInto: "1fd9f6ec6d" },
  { label: "E46", iconId: "f770e1364d", rank: 1218, key: "speed", mergedInto: "4648c9e5ec" },
  { label: "F11", iconId: "1b78baf593", rank: 1219, key: "speed", mergedInto: "4648c9e5ec" },
  { label: "E1", iconId: "00f9b3d837", rank: 1220, key: "occupancy_pips", mergedInto: "255187b044" },
  { label: "E6", iconId: "2bdce7d16b", rank: 1221, key: "occupancy_pips", mergedInto: "8ba5ee69bd" },
  { label: "E21", iconId: "67412cfed1", rank: 1222, key: "occupancy_pips", mergedInto: "68681d687e" },
  { label: "E10", iconId: "35d2eef399", rank: 1223, key: "occupancy_pips", mergedInto: "089f2d63e3" },
  { label: "F12", iconId: "1cc634726b", rank: 1226, key: "summon", mergedInto: "ab045955ed" },
  { label: "F38", iconId: "4eff074330", rank: 1227, key: "range", mergedInto: "3ab7e7544c" },
  { label: "F32", iconId: "45f3b5fdda", rank: 1228, key: "target_effects", mergedInto: "a38154c523" },
];

describe("Cove t62u（rank 1212–1228）Kyries 2026-12-03 merged_into", () => {
  it("15 枚保留 iconId 与 key，notes 写明 named merged_into", () => {
    for (const row of NAMED_MERGED_INTO) {
      const icon = byIconId.get(row.iconId);
      expect(icon, row.label).toBeDefined();
      if (!icon) continue;
      expect(icon.rank, row.label).toBe(row.rank);
      expect(icon.iconId, row.label).toBe(row.iconId);
      expect(icon.key, row.label).toBe(row.key);
      expect(icon.notes, row.label).toContain("Kyries 2026-12-03 点名 named");
      expect(icon.notes, row.label).toContain(`merged_into=${row.mergedInto}`);
      expect(icon.notes, row.label).toContain("保留印刷指纹");
    }
  });

  it("E44 保持 life 新 hash，不写 merged_into", () => {
    const icon = byIconId.get("d6782c39ad");
    expect(icon?.rank).toBe(1224);
    expect(icon?.key).toBe("life");
    expect(icon?.group).toBe("life");
    expect(icon?.notes).toContain("新 hash");
    expect(icon?.notes).not.toContain("merged_into=");
  });

  it("F56 改为 wound 且 merged_into=163b31751a，不再是 life", () => {
    const icon = byIconId.get("8af845ad07");
    expect(icon?.rank).toBe(1225);
    expect(icon?.key).toBe("wound");
    expect(icon?.kind).toBe("damage_type");
    expect(icon?.group).toBe("wound");
    expect(icon?.key).not.toBe("life");
    expect(icon?.notes).toContain("merged_into=163b31751a");
    expect(icon?.meaning_en).toBe("Wound");
  });
});