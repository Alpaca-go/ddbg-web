import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { createIconLookup } from "../../../src/shared/icons";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import {
  buildHeroStats,
  normalizedHeroStatCardSchema,
} from "../../../src/core/heroes/hero-stat.build";
import { buildHigherHeroDefence } from "../../../src/core/heroes/hero-higher-defence.build";
import {
  isRevisedHigherDefence,
  readHigherHeroDefence,
} from "../../../src/core/heroes/hero-higher-defence";

const json = (path: string) =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
const raw = rawFileSchema.parse(json("extract/corebox/raw/hero_stat.json"));
const dictionary = iconDictionarySchema.parse(json("dictionary/icon-dictionary-v1.8.json"));
const lookup = createIconLookup(dictionary);
const cards = buildHeroStats(raw, dictionary).cards;
const rawIcon = (rawId: string, side: "front" | "back", index: number) =>
  raw.cards.find((c) => c.id === rawId)!.faces[side]!.icons[index]!.iconId;
const P001_BACK_9 = rawIcon("hero_stat:p001", "back", 9);
const P004_FRONT_11 = rawIcon("hero_stat:p004", "front", 11);

it("八卡独立黄金表：完整左右栏，不把Shuffle/Disease当作持续状态或外推其他卡", () => {
  expect(
    cards
      .filter(
        (c) =>
          c.rules?.higherConditionDefence &&
          !isRevisedHigherDefence(`${c.rawId}:${c.face}`) &&
          !["BOUNTY HUNTER", "PLAGUE DOCTOR", "GRAVE ROBBER", "OCCULTIST"].includes(c.name),
      )
      .map((c) => [
        c.id,
        readHigherHeroDefence(c)!.resistances,
        readHigherHeroDefence(c)!.immunities,
      ]),
  ).toEqual([
    ["hero_stat:core:h01:p001:back", ["stun", "shuffle"], []],
    ["hero_stat:core:h01:p002:front", ["stun", "debuff"], ["shuffle"]],
    ["hero_stat:core:h02:p003:back", ["bleed", "blight"], []],
    ["hero_stat:core:h02:p004:front", ["stun", "bleed", "blight"], []],
    ["hero_stat:core:h04:p007:back", ["stun", "bleed"], []],
    ["hero_stat:core:h04:p008:front", ["stun", "bleed", "blight"], []],
    ["hero_stat:core:h05:p009:back", ["stun", "bleed"], []],
    ["hero_stat:core:h05:p010:front", ["stun", "bleed"], ["disease"]],
    ["hero_stat:core:h08:p015:back", ["stun", "shuffle"], []],
    ["hero_stat:core:h08:p016:front", ["stun"], ["shuffle"]],
    ["hero_stat:core:h11:p022:front", ["stun", "blight"], []],
    ["hero_stat:core:h11:p023:front", ["stun"], ["blight"]],
  ]);
  expect(
    cards
      .filter((c) => c.level === 1 && c.rules?.higherConditionDefence)
      .map((c) => [c.id, readHigherHeroDefence(c)?.resistances]),
  ).toEqual([["hero_stat:core:h08:p015:front", ["shuffle"]]]);
  expect(
    cards.filter(
      (c) =>
        c.rules?.conditionDefence &&
        ![
          "PLAGUE DOCTOR",
          "GRAVE ROBBER",
          "OCCULTIST",
          "JESTER",
          "ARBALEST",
          "ABOMINATION",
        ].includes(c.name),
    ),
  ).toHaveLength(5);
  expect(
    cards.find((c) => c.id === "hero_stat:core:h01:p001:back")!.verification.reasons,
  ).toContain(`icon:${P001_BACK_9}`);
  expect(
    cards
      .find((c) => c.id === "hero_stat:core:h02:p004:front")!
      .icons.find((i) => i.iconId === P004_FRONT_11)!.naming,
  ).toBe("unverified");
});
it("生成确定/不突变，图标缺失/重复/跨左右栏/标题漂移及身份漂移拒绝", () => {
  const before = structuredClone(raw);
  expect(buildHeroStats(raw, dictionary).cards).toEqual(cards);
  expect(raw).toEqual(before);
  const original = raw.cards.find((c) => c.id === "hero_stat:p001")!.faces.back!;
  for (const mutate of [
    (face: typeof original) => {
      face.icons = face.icons.filter((i) => i.iconId !== P001_BACK_9);
    },
    (face: typeof original) => {
      face.icons.push(structuredClone(face.icons.find((i) => i.iconId === P001_BACK_9)!));
    },
    (face: typeof original) => {
      const icon = face.icons.find((i) => i.iconId === P001_BACK_9)!;
      icon.bbox = [50, icon.bbox[1], 55, icon.bbox[3]];
    },
    (face: typeof original) => {
      face.spans = face.spans.filter((s) => s.t !== "Resistances        Immunities");
    },
  ]) {
    const face = structuredClone(original);
    mutate(face);
    expect(() => buildHigherHeroDefence("hero_stat:p001:back", face, lookup)).toThrow(/高等级防御/);
  }
  expect(buildHigherHeroDefence("hero_stat:p001:front", original, lookup)).toBeUndefined();
});

it("高等级抗性按已确认语义和栏位核对，接受同义图样", () => {
  const card = raw.cards.find((entry) => entry.id === "hero_stat:p002")!;
  const face = structuredClone(card.faces.front);
  const original = face.icons.find((icon) => {
    const resolved = resolveGlyphEffect(icon.iconId);
    return resolved.kind === "semantic" && resolved.effect.key === "stun";
  })!.iconId;
  const variant = "0".repeat(10);
  face.icons.find((icon) => icon.iconId === original)!.iconId = variant;
  const oldIcon = lookup.resolve(original);
  const varied = {
    resolve: (id: string) => (id === variant ? { ...oldIcon, iconId: id } : lookup.resolve(id)),
  };
  expect(buildHigherHeroDefence("hero_stat:p002:front", face, varied)?.resistances).toEqual([
    "stun",
    "debuff",
  ]);
});

it("仅在本卡已核准的印刷位置解释词典未登记的防御图样", () => {
  const card = raw.cards.find((entry) => entry.id === "hero_stat:p001")!;
  const face = structuredClone(card.faces.back!);
  const variant = "0".repeat(10);
  face.icons[9]!.iconId = variant;
  expect(buildHigherHeroDefence("hero_stat:p001:back", face, lookup)?.resistances).toEqual([
    "stun",
    "shuffle",
  ]);
  // 两个待审图样的顺序也属于卡面核准的一部分。
  [face.icons[9]!.bbox, face.icons[10]!.bbox] = [face.icons[10]!.bbox, face.icons[9]!.bbox];
  expect(() => buildHigherHeroDefence("hero_stat:p001:back", face, lookup)).toThrow(/左右栏漂移/);
});
it("规范化schema与读取拒绝伪造审批/卡级别/免疫栏，不以同名卡或attrsVerified覆盖限定范围", () => {
  const card = cards.find((c) => c.id === "hero_stat:core:h05:p010:front")!;
  const withHigher = (patch: Record<string, unknown>) => {
    const higher = { ...card.rules!.higherConditionDefence!, ...patch };
    return {
      ...card,
      rules: { ...card.rules, higherConditionDefence: higher },
      annotation_higher_condition_defence: higher,
    };
  };
  for (const bad of [
    { ...card, name: "CRUSADER" },
    { ...card, level: 2 },
    withHigher({ source: "print_back" }),
    withHigher({ resistances: ["stun"] }),
    withHigher({ immunities: ["shuffle"] }),
  ]) {
    expect(normalizedHeroStatCardSchema.safeParse(bad).success).toBe(false);
    expect(readHigherHeroDefence(bad as typeof card)).toBeUndefined();
  }
  expect(readHigherHeroDefence({ ...card, attributesVerified: false })).toBeUndefined();
});
