import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import {
  buildHeroStats,
  normalizedHeroStatCardSchema,
} from "../../../src/core/heroes/hero-stat.build";
import { readHigherHeroDefence } from "../../../src/core/heroes/hero-higher-defence";

const json = (path: string) =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
const raw = rawFileSchema.parse(json("extract/corebox/raw/hero_stat.json"));
const dictionary = iconDictionarySchema.parse(json("dictionary/icon-dictionary-v1.8.json"));
const built = buildHeroStats(raw, dictionary);
const cards = built.cards.filter((c) => c.name === "BOUNTY HUNTER");
const isSemanticKey = (iconId: string, key: string) => {
  const resolved = resolveGlyphEffect(iconId);
  return resolved.kind === "semantic" && resolved.effect.key === key;
};
const p006BleedIcon = raw.cards.find((c) => c.id === "hero_stat:p006")!.faces.front.icons[11]!
  .iconId;

it("三面独立黄金值与完整防御", () => {
  expect(
    cards.map((c) => [
      c.id,
      c.level,
      c.life,
      c.dodge,
      c.speed,
      c.rules?.conditionDefence ?? readHigherHeroDefence(c),
    ]),
  ).toEqual([
    [
      "hero_stat:core:h03:p005:front",
      1,
      14,
      1,
      2,
      {
        resistances: ["stun"],
        immunities: [],
        source: "print_front",
      },
    ],
    [
      "hero_stat:core:h03:p005:back",
      2,
      18,
      2,
      2,
      {
        resistances: ["stun", "debuff"],
        immunities: [],
        source: "print_back",
      },
    ],
    [
      "hero_stat:core:h03:p006:front",
      3,
      23,
      3,
      2,
      {
        resistances: ["stun", "debuff", "bleed"],
        immunities: [],
        source: "print_front",
      },
    ],
  ]);
  expect(built.cards.filter((c) => c.name === "BOUNTY HUNTER")).toHaveLength(3);
  expect(cards[0]!.rules?.buffDefence).toEqual({
    resistant: false,
    immune: false,
    source: "print_front",
  });
});

it("III限定图标只在该卡左栏解释，整卡未验证与全局词典原样保留", () => {
  const beforeRaw = structuredClone(raw),
    beforeDictionary = structuredClone(dictionary);
  const third = cards[2]!;
  expect(readHigherHeroDefence(third)!.resistances).toEqual(["stun", "debuff", "bleed"]);
  expect(third.icons.find((i) => i.iconId === p006BleedIcon)).toMatchObject({
    naming: "unverified",
    value: null,
  });
  expect(third.verification).toEqual({
    unverified: true,
    reasons: [`icon:${p006BleedIcon}`],
  });
  expect(dictionary.icons.find((i) => i.iconId === p006BleedIcon)!.status).toBe("unreviewed");
  expect(cards.slice(0, 2).every((c) => !c.verification.unverified)).toBe(true);
  expect(buildHeroStats(raw, dictionary)).toEqual(built);
  expect(raw).toEqual(beforeRaw);
  expect(dictionary).toEqual(beforeDictionary);
});

it("三张完整左右栏逐面守门：缺失、重复、移入免疫栏、未知新增图标均拒绝", () => {
  for (const c of cards)
    for (const change of ["missing", "duplicate", "side", "extra"] as const) {
      const changed = structuredClone(raw),
        face = changed.cards.find((r) => r.id === c.rawId)!.faces[c.face]!;
      const icon = face.icons.find((i) => isSemanticKey(i.iconId, "stun"))!;
      if (change === "missing") face.icons = face.icons.filter((i) => i !== icon);
      if (change === "duplicate") face.icons.push(structuredClone(icon));
      if (change === "side") icon.bbox = [46, 135, 55, 145];
      if (change === "extra") face.icons.push({ iconId: "0".repeat(10), bbox: [31, 135, 36, 145] });
      expect(() => buildHeroStats(changed, dictionary)).toThrow(/漂移/);
    }
});

it("限定审批不可换英雄、等级、数字或源页，不能把局部获批清成整卡已验证", () => {
  for (const c of cards)
    for (const patch of [
      { life: c.life + 1 },
      { speed: 3 },
      { name: "JESTER" },
      { level: 1 + c.level },
      { source: { ...c.source, page: 99 } },
    ])
      expect(normalizedHeroStatCardSchema.safeParse({ ...c, ...patch }).success).toBe(false);
  const third = cards[2]!;
  for (const patch of [
    { immunities: ["bleed"] },
    { resistances: ["stun", "bleed"] },
    { source: "print_back" },
  ])
    expect(
      normalizedHeroStatCardSchema.safeParse({
        ...third,
        annotation_higher_condition_defence: {
          ...third.rules!.higherConditionDefence!,
          ...patch,
        },
      }).success,
    ).toBe(false);
  expect(
    normalizedHeroStatCardSchema.safeParse({
      ...cards[0]!,
      annotation_condition_defence: {
        ...cards[0]!.rules!.conditionDefence!,
        source: "print_back",
      },
    }).success,
  ).toBe(false);
  expect(
    normalizedHeroStatCardSchema.safeParse({
      ...third,
      verification: { unverified: false, reasons: [] },
    }).success,
  ).toBe(false);
  const old = built.cards[1]!;
  expect(
    readHigherHeroDefence({
      ...old,
      rules: { ...old.rules, higherConditionDefence: third.rules!.higherConditionDefence! },
      annotation_higher_condition_defence: third.rules!.higherConditionDefence!,
    }),
  ).toBeUndefined();
});

it("生成数据含获批面，不生成III背面或Jester；数字/来源漂移拒绝", () => {
  const file = json("normalized/corebox/hero_stat.json");
  expect(built).toEqual({
    ...file,
    sources: { ...file.sources, raw: "extract/corebox/raw/hero_stat.json" },
    cards: file.cards.filter(
      (c: { id: string }) =>
        !c.id.startsWith("hero_stat:warrens:") &&
        !c.id.startsWith("hero_stat:cove:") &&
        !c.id.startsWith("hero_stat:weald:") &&
        !c.id.startsWith("hero_stat:musketeer:"),
    ),
  });
  expect(built.cards.some((c) => c.rawId === "hero_stat:p006" && c.face === "back")).toBe(false);
  expect(built.cards.some((c) => c.name === "JESTER")).toBe(true);
  for (const c of cards)
    for (const key of ["page", "number", "speed", "name"] as const) {
      const changed = structuredClone(raw),
        face = changed.cards.find((r) => r.id === c.rawId)!.faces[c.face]!;
      if (key === "page") face.page = 99;
      if (key === "number") face.spans.find((s) => s.t === String(c.life))!.t = "99";
      if (key === "speed") face.icons = face.icons.filter((i) => !isSemanticKey(i.iconId, "speed"));
      if (key === "name") face.spans.find((s) => s.t === "BOUNTY HUNTER")!.t = "JESTER";
      expect(() => buildHeroStats(changed, dictionary)).toThrow();
    }
});
