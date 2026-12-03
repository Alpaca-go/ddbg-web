import additions from "../../../dictionary/print-icon-additions.json";
import { describe, expect, it } from "vitest";

/** 整合分支错开 #883（1232）/#887（1233）后为 1234–1246 */
const BATCH = [
  { label: "F6", iconId: "0f98c11a08", key: "life", rank: 1234, value: 60, valueInGlyph: true },
  { label: "F26", iconId: "3954e5a006", key: "life", rank: 1235, value: 30, valueInGlyph: true },
  { label: "F27", iconId: "3b173828d1", key: "skill_number", rank: 1236 },
  { label: "F13", iconId: "1d881fa183", key: "debuff", rank: 1237 },
  { label: "F50", iconId: "6e3eba6f1a", key: "debuff", rank: 1238 },
  { label: "F112", iconId: "f809025a0b", key: "debuff", rank: 1239 },
  { label: "F63", iconId: "9ef3662236", key: "bleed", rank: 1240 },
  { label: "F72", iconId: "a94f653061", key: "damage", rank: 1241, value: 2, valueInGlyph: true },
  { label: "F80", iconId: "c3ad16245d", key: "disease", rank: 1242 },
  { label: "I25", iconId: "6c5de8d976", key: "loot_token_placement", rank: 1243 },
  { label: "E31", iconId: "9a4d9c733a", key: "monster_support", rank: 1244 },
  { label: "F90", iconId: "d47ccadef0", key: "negative_quirk", rank: 1245 },
  { label: "I40", iconId: "a1f68d40d7", key: "high_ground", rank: 1246 },
] as const;

const UNTOUCHED = new Set(["48dba55bf2", "730a1c073a", "ec94a38a82"]);

describe("Cove Kyries 2026-12-03：13 枚点名图标", () => {
  const byId = new Map(additions.map((row) => [row.iconId, row]));

  it("rank 1234–1246 全部在 additions，key 与 merged_into 口径", () => {
    for (const row of BATCH) {
      const entry = byId.get(row.iconId);
      expect(entry, row.label).toBeDefined();
      expect(entry!.rank).toBe(row.rank);
      expect(entry!.key).toBe(row.key);
      expect(entry!.source).toBe("kyries_approved_proposal_2026-12-03");
      expect(entry!.notes.includes("merged_into=")).toBe(false);
      if ("valueInGlyph" in row && row.valueInGlyph) {
        expect(entry!.value_in_glyph).toBe(true);
        expect(entry!.value).toBe(row.value);
      }
    }
    for (const iconId of UNTOUCHED) {
      const before = additions.filter((r) => r.rank < 1232 && r.iconId === iconId);
      expect(before.length).toBe(1);
    }
  });

  it("新语义 notes 显式禁止错误旧 key", () => {
    const e31 = byId.get("9a4d9c733a")!.notes;
    for (const fragment of ["start_monster_support", "start_hero_support", "stance_support_lit"]) {
      expect(e31.includes(fragment)).toBe(true);
    }
    const f90 = byId.get("d47ccadef0")!.notes;
    expect(f90.includes("draw_negative_quirk")).toBe(true);
    const i40 = byId.get("a1f68d40d7")!.notes;
    for (const fragment of ["0b3b996f9c", "occupancy_pips_with_high_ground"]) {
      expect(i40.includes(fragment)).toBe(true);
    }
  });
});