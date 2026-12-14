import { describe, expect, it } from "vitest";
import { curioEffectSchema } from "../../../src/shared/curios/curio";
import { curioPrintedValueOfEffect } from "../../../src/shared/curios/printed-row";
import {
  buildCurioEffectFromIcon,
  curioIconKeyOfEffect,
  getIconEffect,
  hasIconEffect,
  iconEffectsCatalogSchema,
  isArtIgnoreKey,
  loadIconEffectsCatalog,
  requireIconEffect,
  resolveIconDisplay,
} from "../../../src/shared/dictionary/icon-effects";
import { STATUS_KINDS } from "../../../src/shared/status-kinds";

describe("icon-effects 语义与效果解释表（表 A）", () => {
  const catalog = loadIconEffectsCatalog();

  it("严格覆盖收敛后的 66 条核心语义与 31 条美术忽略项，无历史冗余键", () => {
    const entryKeys = catalog.entries.map((entry) => entry.key);
    const artKeys = catalog.artIgnoreKeys;
    expect(entryKeys).toEqual([...entryKeys].sort());
    expect(artKeys).toEqual([...artKeys].sort());
    expect(entryKeys.length).toBe(66);
    expect(artKeys.length).toBe(31);

    const entrySet = new Set(entryKeys);
    expect(new Set([...entryKeys, ...artKeys]).size).toBe(entryKeys.length + artKeys.length);

    for (const retired of [
      "bleed_resist",
      "blight_resist",
      "debuff_resist",
      "shuffle_resist",
      "crit_damage",
      "bleed_blight",
      "room_type",
      "loot_token_placement",
      "damage_or_heal_combined_marker",
      "location",
      "level_badge",
      "token_colour",
      "skill_number",
      "room_number",
      "value_badge",
      "draw_positive_quirk",
      "draw_negative_quirk",
      "stance_aggressive_lit",
      "stance_aggressive_unlit",
      "start_hero_aggressive",
    ]) {
      expect(entrySet.has(retired), retired).toBe(false);
      expect(hasIconEffect(retired), retired).toBe(false);
      expect(getIconEffect(retired), retired).toBeUndefined();
    }

    for (const kept of [
      "room_empty",
      "room_dark",
      "room_curio",
      "room_trap",
      "room_treasure",
      "room_lair",
      "room_objective",
      "loot_token",
      "positive_quirk",
      "negative_quirk",
      "stance_aggressive",
      "stance_defensive",
      "stance_ranged",
      "stance_support",
    ]) {
      expect(entrySet.has(kept), kept).toBe(true);
      expect(hasIconEffect(kept), kept).toBe(true);
    }
  });

  it("所有核心战斗状态（STATUS_KINDS）均在表 A 注册为 apply_status 效果原语", () => {
    for (const status of STATUS_KINDS) {
      const entry = requireIconEffect(status);
      expect(entry.role).toBe("effect");
      expect(entry.effect?.primitive).toBe("apply_status");
      if (entry.effect?.primitive === "apply_status") {
        expect(entry.effect.status).toBe(status);
      }
    }
  });

  it("可由解释表直接实例化并校验全部 Curio 效果原语", () => {
    expect(buildCurioEffectFromIcon("stress")).toEqual({ type: "stress", amount: 1 });
    expect(buildCurioEffectFromIcon("gold", { amount: 5 })).toEqual({ type: "gold", amount: 5 });
    expect(buildCurioEffectFromIcon("gold", { amount: 10 })).toEqual({ type: "gold", amount: 10 });
    expect(buildCurioEffectFromIcon("bleed")).toEqual({
      type: "status",
      kind: "bleed",
      amount: 1,
      duration: 3,
    });
    expect(buildCurioEffectFromIcon("blight")).toEqual({
      type: "status",
      kind: "blight",
      amount: 1,
      duration: 3,
    });
    expect(buildCurioEffectFromIcon("buff")).toEqual({
      type: "status",
      kind: "buff",
      duration: 2,
    });
    expect(buildCurioEffectFromIcon("debuff")).toEqual({
      type: "status",
      kind: "debuff",
      duration: 2,
    });
    expect(buildCurioEffectFromIcon("disease")).toEqual({ type: "drawDisease", count: 1 });
    expect(buildCurioEffectFromIcon("positive_quirk")).toEqual({
      type: "drawQuirk",
      polarity: "positive",
      count: 1,
    });
    expect(buildCurioEffectFromIcon("negative_quirk")).toEqual({
      type: "drawQuirk",
      polarity: "negative",
      count: 1,
    });
    expect(buildCurioEffectFromIcon("draw_trinket")).toEqual({ type: "drawTrinket", count: 1 });
    expect(buildCurioEffectFromIcon("roll_for_provisions")).toEqual({
      type: "rollProvision",
      count: 1,
    });

    for (const key of [
      "stress",
      "bleed",
      "blight",
      "buff",
      "debuff",
      "disease",
      "positive_quirk",
      "negative_quirk",
      "draw_trinket",
      "roll_for_provisions",
    ]) {
      const built = buildCurioEffectFromIcon(key);
      expect(() => curioEffectSchema.parse(built)).not.toThrow();
      expect(curioIconKeyOfEffect(built)).toBe(key);
    }
    expect(curioIconKeyOfEffect(buildCurioEffectFromIcon("gold", { amount: 5 }))).toBe("gold");
    expect(curioPrintedValueOfEffect(buildCurioEffectFromIcon("stress"))).toBe("+1");
    expect(curioPrintedValueOfEffect(buildCurioEffectFromIcon("bleed"))).toBe("1 · 3t");
    expect(curioPrintedValueOfEffect(buildCurioEffectFromIcon("buff"))).toBe("2t");
    expect(curioPrintedValueOfEffect(buildCurioEffectFromIcon("gold", { amount: 10 }))).toBe("10");
    expect(curioPrintedValueOfEffect(buildCurioEffectFromIcon("disease"))).toBe("");
    expect(() => buildCurioEffectFromIcon("gold")).toThrow("金币 Curio 效果必须指定有效面额");
    expect(() => buildCurioEffectFromIcon("dodge")).toThrow("不是可执行效果");
    expect(() => buildCurioEffectFromIcon("stun")).toThrow("未定义 Curio 效果映射");
    expect(() => buildCurioEffectFromIcon("draw_positive_quirk")).toThrow("语义效果解释表缺少词条");
  });

  it("提供清晰的展示查询与美术忽略判断，并拒绝不一致的 schema 数据", () => {
    expect(resolveIconDisplay("range")).toMatchObject({ en: "Range", zh: "射程" });
    expect(resolveIconDisplay("damage")).toMatchObject({ en: "Damage", zh: "伤害" });
    expect(resolveIconDisplay("stance_aggressive")).toMatchObject({ zh: "进攻站位" });
    expect(getIconEffect("skill_art")).toBeUndefined();
    expect(isArtIgnoreKey("skill_art")).toBe(true);
    expect(isArtIgnoreKey("damage_or_heal_combined_marker")).toBe(true);
    expect(isArtIgnoreKey("location")).toBe(true);
    expect(isArtIgnoreKey("stance_unlit")).toBe(true);
    expect(isArtIgnoreKey("tile_start_marker")).toBe(true);
    expect(isArtIgnoreKey("stance_aggressive_unlit")).toBe(false);
    expect(isArtIgnoreKey("start_hero_support")).toBe(false);
    expect(isArtIgnoreKey("bleed")).toBe(false);
    expect(() => requireIconEffect("missing_key")).toThrow("语义效果解释表缺少词条");

    expect(() =>
      iconEffectsCatalogSchema.parse({
        schema: "ddbg-icon-effects-v1",
        artIgnoreKeys: ["bleed"],
        entries: [requireIconEffect("bleed")],
      }),
    ).toThrow("不得同时出现在 entries 与 artIgnoreKeys");
  });
});
