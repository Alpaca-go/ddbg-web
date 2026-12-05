import { printIcon, printSourceIcon } from "../../../src/shared/print-icons";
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
  {
    label: "E5",
    iconId: printIcon("start_hero_defensive", 1212),
    rank: 1212,
    key: "start_hero_defensive",
    mergedInto: printIcon("start_hero_defensive", 220),
  },
  {
    label: "E20",
    iconId: printIcon("start_hero_defensive", 1213),
    rank: 1213,
    key: "start_hero_defensive",
    mergedInto: printIcon("start_hero_defensive", 220),
  },
  {
    label: "E34",
    iconId: printIcon("start_hero_defensive", 1214),
    rank: 1214,
    key: "start_hero_defensive",
    mergedInto: printIcon("start_hero_defensive", 220),
  },
  {
    label: "E13",
    iconId: printIcon("tool_provision", 1215),
    rank: 1215,
    key: "tool_provision",
    mergedInto: printIcon("tool_provision", 222),
  },
  {
    label: "E14",
    iconId: printIcon("dodge", 1216),
    rank: 1216,
    key: "dodge",
    mergedInto: printIcon("dodge", 912),
  },
  {
    label: "E43",
    iconId: printIcon("stun", 1217),
    rank: 1217,
    key: "stun",
    mergedInto: printIcon("stun", 15),
  },
  {
    label: "E46",
    iconId: printIcon("speed", 1218),
    rank: 1218,
    key: "speed",
    mergedInto: printIcon("speed", 4),
  },
  {
    label: "F11",
    iconId: printIcon("speed", 1219),
    rank: 1219,
    key: "speed",
    mergedInto: printIcon("speed", 4),
  },
  {
    label: "E1",
    iconId: printIcon("occupancy_pips", 1220),
    rank: 1220,
    key: "occupancy_pips",
    mergedInto: printIcon("occupancy_pips", 124),
  },
  {
    label: "E6",
    iconId: printIcon("occupancy_pips", 1221),
    rank: 1221,
    key: "occupancy_pips",
    mergedInto: printIcon("occupancy_pips", 1028),
  },
  {
    label: "E21",
    iconId: printIcon("occupancy_pips", 1222),
    rank: 1222,
    key: "occupancy_pips",
    mergedInto: printIcon("occupancy_pips", 1024),
  },
  {
    label: "E10",
    iconId: printIcon("occupancy_pips", 1223),
    rank: 1223,
    key: "occupancy_pips",
    mergedInto: printIcon("occupancy_pips", 155),
  },
  {
    label: "F12",
    iconId: printIcon("summon", 1226),
    rank: 1226,
    key: "summon",
    mergedInto: printIcon("summon", 209),
  },
  {
    label: "F38",
    iconId: printSourceIcon(
      "extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:14",
    ),
    rank: 1227,
    key: "range",
    mergedInto: printIcon("range", 2),
  },
  {
    label: "F32",
    iconId: printSourceIcon(
      "extension/cove/raw/monster_large.json:monster_large:cove:p001:front:36",
    ),
    rank: 1228,
    key: "target_effects",
    mergedInto: printIcon("target_effects", 11),
  },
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
    const icon = byIconId.get(printIcon("life", 1224));
    expect(icon?.rank).toBe(1224);
    expect(icon?.key).toBe("life");
    expect(icon?.group).toBe("life");
    expect(icon?.notes).toContain("新 hash");
    expect(icon?.notes).not.toContain("merged_into=");
  });

  it("F56 使用 wound，并记录同义目标", () => {
    const icon = byIconId.get(
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:32"),
    );
    expect(icon?.rank).toBe(1225);
    expect(icon?.key).toBe("wound");
    expect(icon?.kind).toBe("damage_type");
    expect(icon?.group).toBe("wound");
    expect(icon?.key).not.toBe("life");
    expect(icon?.notes).toContain(`merged_into=${printIcon("wound", 176)}`);
    expect(icon?.meaning_en).toBe("Wound");
  });
});
