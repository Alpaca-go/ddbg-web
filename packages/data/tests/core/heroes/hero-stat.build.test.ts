import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createIconLookup } from "../../../src/shared/icons";
import {
  buildHeroStats,
  normalizedHeroStatCardSchema,
} from "../../../src/core/heroes/hero-stat.build";
import {
  approvedHeroStats,
  canonicalHeroStatCardSchema,
  normalizedHeroStatFileSchema,
} from "../../../src/core/heroes/hero-stat";
import { loadNormalizedCorebox } from "../../../src/write";

const json = (file: string) =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8"));

/** 旧来源校验仍按 rawId:face；canonical 卡只用于验证新 ID。 */
const withLegacyId = <T extends { rawId?: string; face?: "front" | "back" }>(card: T) => ({
  ...card,
  id: `${card.rawId}:${card.face}`,
});
const raw = rawFileSchema.parse(json("extract/corebox/raw/hero_stat.json"));
const dictionary = iconDictionarySchema.parse(json("dictionary/icon-dictionary-v1.8.json"));
const built = buildHeroStats(raw, dictionary);
const first = approvedHeroStats[0]!;
const isSemanticKey = (iconId: string, key: string) => {
  const resolved = resolveGlyphEffect(iconId);
  return resolved.kind === "semantic" && resolved.effect.key === key;
};
const rawIcon = (rawId: string, side: "front" | "back", index: number) =>
  raw.cards.find((c) => c.id === rawId)!.faces[side]!.icons[index]!.iconId;
const P003_FRONT_9 = rawIcon("hero_stat:p003", "front", 9);
const P001_BACK_9 = rawIcon("hero_stat:p001", "back", 9);
const P001_BACK_10 = rawIcon("hero_stat:p001", "back", 10);

describe("八名英雄24面获批属性", () => {
  it("限定五个 I 级 id 的完整防御，红滴读 Bleed，不修改原图标或词典", () => {
    expect(
      built.cards
        .filter(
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
        )
        .map((c) => [c.id, c.rules?.conditionDefence]),
    ).toEqual([
      [
        "hero_stat:core:h01:p001:front",
        {
          resistances: ["stun"],
          immunities: [],
          source: "print_front",
        },
      ],
      [
        "hero_stat:core:h02:p003:front",
        {
          resistances: ["bleed"],
          immunities: [],
          source: "print_front",
        },
      ],
      [
        "hero_stat:core:h04:p007:front",
        {
          resistances: ["stun"],
          immunities: [],
          source: "print_front",
        },
      ],
      [
        "hero_stat:core:h05:p009:front",
        {
          resistances: ["bleed"],
          immunities: [],
          source: "print_front",
        },
      ],
      [
        "hero_stat:core:h03:p005:front",
        {
          resistances: ["stun"],
          immunities: [],
          source: "print_front",
        },
      ],
    ]);
    const hellion = built.cards.find((c) => c.id === "hero_stat:core:h02:p003:front")!;
    const annotation = hellion.rules!.conditionDefence!;
    for (const card of [
      { ...hellion, annotation_condition_defence: { ...annotation, resistances: ["stun"] } },
      { ...hellion, annotation_condition_defence: { ...annotation, immunities: ["bleed"] } },
      { ...built.cards[1], annotation_condition_defence: annotation },
    ])
      expect(normalizedHeroStatCardSchema.safeParse(withLegacyId(card)).success).toBe(false);
    const originalIcon = createIconLookup(dictionary).resolve(P003_FRONT_9);
    expect(hellion.icons.find((i) => i.iconId === P003_FRONT_9)).toEqual(originalIcon);
    expect(originalIcon.naming).toBe("unverified");
  });
  it("免疫栏增加图标或抗性图标移到右栏时拒绝，不能只靠文字行通过", () => {
    for (const mutate of [
      (face: (typeof raw.cards)[number]["faces"]["front"]) => {
        const stunIcon = face.icons.find((i) => isSemanticKey(i.iconId, "stun"))!;
        face.icons.push({ iconId: stunIcon.iconId, bbox: [46, 135, 55, 145] });
      },
      (face: (typeof raw.cards)[number]["faces"]["front"]) => {
        face.icons.find((i) => isSemanticKey(i.iconId, "stun"))!.bbox = [46, 135, 55, 145];
      },
    ]) {
      const changed = structuredClone(raw);
      mutate(changed.cards[0]!.faces.front);
      expect(() => buildHeroStats(changed, dictionary)).toThrow("完整框漂移");
    }
  });
  it("只核获批 I 级 Buff 抗性栏；栏位漂移拒绝，其他图标仍保留未验证", () => {
    expect(built.cards.filter((c) => c.rules?.buffDefence).map((c) => c.id)).toEqual([
      "hero_stat:core:h01:p001:front",
      "hero_stat:core:h02:p003:front",
      "hero_stat:core:h04:p007:front",
      "hero_stat:core:h05:p009:front",
      "hero_stat:core:h03:p005:front",
      "hero_stat:core:h07:p013:front",
      "hero_stat:core:h09:p017:front",
      "hero_stat:core:h10:p019:front",
      "hero_stat:core:h06:p011:front",
      "hero_stat:core:h08:p015:front",
      "hero_stat:core:h11:p021:front",
    ]);
    expect(built.cards.find((c) => c.id === "hero_stat:core:h02:p003:front")).toMatchObject({
      rules: { buffDefence: { resistant: false, immune: false, source: "print_front" } },
      verification: {
        unverified: true,
        reasons: expect.arrayContaining([`icon:${P003_FRONT_9}`]),
      },
    });
    const changed = structuredClone(raw);
    const face = changed.cards.find((c) => c.id === "hero_stat:p001")!.faces.front!;
    const stunIconId = face.icons.find((i) => isSemanticKey(i.iconId, "stun"))!.iconId;
    const buffIconId = dictionary.icons.find(
      (i) => i.key === "buff" && i.status === "confirmed",
    )!.iconId;
    face.lines.find((l) => l.text === `{icon:${stunIconId}}`)!.text += ` {icon:${buffIconId}}`;
    expect(() => buildHeroStats(changed, dictionary)).toThrow(/Buff.*漂移/);
  });
  it("独立预期锁定 raw id + face、英雄、等级及原四英雄获批值", () => {
    // 直接来自获批核对表 §3，不从实现映射反推；III 级不能继承 I/II Speed。
    expect(
      built.cards
        .filter(
          (c) =>
            ![
              "BOUNTY HUNTER",
              "PLAGUE DOCTOR",
              "GRAVE ROBBER",
              "OCCULTIST",
              "JESTER",
              "ARBALEST",
              "ABOMINATION",
            ].includes(c.name),
        )
        .map((card) => [card.id, card.name, card.level, card.life, card.dodge, card.speed]),
    ).toEqual([
      ["hero_stat:core:h01:p001:front", "CRUSADER", 1, 17, 0, 1],
      ["hero_stat:core:h01:p001:back", "CRUSADER", 2, 24, 1, 1],
      ["hero_stat:core:h01:p002:front", "CRUSADER", 3, 32, 2, 1],
      ["hero_stat:core:h02:p003:front", "HELLION", 1, 14, 1, 2],
      ["hero_stat:core:h02:p003:back", "HELLION", 2, 18, 2, 2],
      ["hero_stat:core:h02:p004:front", "HELLION", 3, 24, 3, 2],
      ["hero_stat:core:h04:p007:front", "HIGHWAYMAN", 1, 12, 1, 2],
      ["hero_stat:core:h04:p007:back", "HIGHWAYMAN", 2, 17, 2, 2],
      ["hero_stat:core:h04:p008:front", "HIGHWAYMAN", 3, 22, 3, 3],
      ["hero_stat:core:h05:p009:front", "VESTAL", 1, 12, 0, 1],
      ["hero_stat:core:h05:p009:back", "VESTAL", 2, 17, 1, 1],
      ["hero_stat:core:h05:p010:front", "VESTAL", 3, 22, 2, 2],
    ]);
    expect(built.cards.every((card) => card.attributesVerified)).toBe(true);
    expect(
      built.cards.filter((card) => card.verification.unverified).length,
    ).toBeGreaterThanOrEqual(10);
  });

  it("只输出获批面，无映射不输出，不把 III 级背面或其他英雄补成默认数值", () => {
    expect(buildHeroStats(raw, dictionary, []).cards).toEqual([]);
    expect(buildHeroStats(raw, dictionary, [first]).cards).toEqual([built.cards[0]]);
    expect(built.cards.some((card) => card.rawId === "hero_stat:p011")).toBe(true);
    expect(
      built.cards.some((card) => card.rawId === "hero_stat:p002" && card.face === "back"),
    ).toBe(false);
    expect(() =>
      buildHeroStats(raw, dictionary, [{ ...first, rawId: "hero_stat:p002", face: "back" }]),
    ).toThrow("卡背");
  });

  it("保留全部非装饰 placement 的图标及原始文字，不因属性获批清除未验证", () => {
    const lookup = createIconLookup(dictionary);
    for (const card of built.cards) {
      const face = raw.cards.find((entry) => entry.id === card.rawId)!.faces[card.face]!;
      expect(card.lines).toEqual(face.lines.map((line) => line.text));
      expect(card.icons).toEqual(
        face.icons.filter((icon) => !icon.decor).map((icon) => lookup.resolve(icon.iconId)),
      );
      for (const icon of card.icons.filter((icon) => icon.naming === "unverified")) {
        expect(card.verification.reasons).toContain(`icon:${icon.iconId}`);
        expect(card.verification.unverified).toBe(true);
      }
    }
    const unverified = built.cards[1]!;
    expect(unverified.verification.reasons).toEqual([
      `icon:${P001_BACK_9}`,
      `icon:${P001_BACK_10}`,
    ]);
    expect(
      normalizedHeroStatCardSchema.safeParse(
        withLegacyId({
          ...unverified,
          verification: { unverified: false, reasons: [] },
        }),
      ).success,
    ).toBe(false);
  });

  it("词典未收的新增图标原样保留 ID / null，不给它命名", () => {
    const changed = structuredClone(raw);
    changed.cards[0]!.faces.front.icons.push({ iconId: "0".repeat(10), bbox: [1, 1, 2, 2] });
    const card = buildHeroStats(changed, dictionary, [first]).cards[0]!;
    expect(card.icons.at(-1)).toMatchObject({
      iconId: "0".repeat(10),
      in_dictionary: false,
      key: null,
      value: null,
      naming: "unverified",
    });
    expect(card.verification).toEqual({ unverified: true, reasons: [`icon:${"0".repeat(10)}`] });
  });

  it("拒绝缺失 / 重复 raw、重复面、身份 / 文件 / 页码漂移与面交换", () => {
    const missing = { ...raw, cards: raw.cards.slice(1) };
    expect(() => buildHeroStats(missing, dictionary)).toThrow("唯一存在");
    expect(() =>
      buildHeroStats({ ...raw, cards: [...raw.cards, raw.cards[0]!] }, dictionary),
    ).toThrow("唯一存在");
    expect(() => buildHeroStats(raw, dictionary, [first, first])).toThrow("重复");
    for (const patch of [
      { name: "Wrong" },
      { level: 2 },
      { face: "back" as const },
      { rawId: "hero_stat:p099" },
    ])
      expect(() => buildHeroStats(raw, dictionary, [{ ...first, ...patch }])).toThrow();
    for (const patch of [{ file: "wrong.pdf" }, { page: 2 }]) {
      const changed = structuredClone(raw);
      Object.assign(changed.cards[0]!.faces.front, patch);
      expect(() => buildHeroStats(changed, dictionary)).toThrow("身份漂移");
    }
    const card = built.cards[0]!;
    expect(canonicalHeroStatCardSchema.safeParse({ ...card, id: card.rawId }).success).toBe(false);
    const published = normalizedHeroStatFileSchema.parse(json("normalized/corebox/hero_stat.json"));
    expect(
      normalizedHeroStatFileSchema.safeParse({ ...published, cards: [card, card] }).success,
    ).toBe(false);
  });

  it("拒绝脏值、数字 / Speed 冲突及已确认属性图标退回未确认", () => {
    for (const field of ["life", "dodge", "speed"] as const) {
      for (const value of [null, undefined, -1, 1.5, "1", NaN])
        expect(() =>
          buildHeroStats(raw, dictionary, [{ ...first, [field]: value } as typeof first]),
        ).toThrow();
      expect(() => buildHeroStats(raw, dictionary, [{ ...first, [field]: 99 }])).toThrow("冲突");
    }
    expect(() => buildHeroStats(raw, dictionary, [{ ...first, life: 0 }])).toThrow();
    const changed = structuredClone(raw);
    changed.cards[0]!.faces.front.spans.find((span) => span.t === "17")!.t = "18";
    expect(() => buildHeroStats(changed, dictionary)).toThrow("冲突");
    const withdrawn = structuredClone(dictionary);
    const lifeId = raw.cards[0]!.faces.front.icons.find((i) =>
      isSemanticKey(i.iconId, "life"),
    )!.iconId;
    withdrawn.icons.find((icon) => icon.iconId === lifeId)!.status = "needs_review";
    expect(() => buildHeroStats(raw, withdrawn)).toThrow("已确认图标");
  });

  it("在原属性位置接受同一已确认语义的不同图样", () => {
    const changed = structuredClone(raw);
    const face = changed.cards.find((card) => card.id === first.rawId)!.faces[first.face]!;
    const lookup = structuredClone(dictionary);
    const lifeId = face.icons.find((i) => isSemanticKey(i.iconId, "life"))!.iconId;
    const life = lookup.icons.find((icon) => icon.iconId === lifeId)!;
    const variant = "0".repeat(10);
    lookup.icons.push({ ...life, iconId: variant, rank: lookup.icons.at(-1)!.rank + 1 });
    face.icons.find((icon) => icon.iconId === life.iconId)!.iconId = variant;
    for (const line of face.lines) line.text = line.text.replaceAll(life.iconId, variant);

    const [card] = buildHeroStats(changed, lookup, [first]).cards;
    expect(card).toMatchObject({
      life: first.life,
      dodge: first.dodge,
      speed: first.speed,
      attributesVerified: true,
    });
    expect(card!.icons).toContainEqual(expect.objectContaining({ iconId: variant, key: "life" }));
  });

  it.each(["life", "dodge", "speed"] as const)("允许按本卡位置核准未登记的 %s 图样", (key) => {
    const changed = structuredClone(raw);
    const face = changed.cards.find((card) => card.id === first.rawId)!.faces[first.face]!;
    const index = face.icons.findIndex((icon) => isSemanticKey(icon.iconId, key));
    const original = face.icons[index]!.iconId;
    const variant = "0".repeat(10);
    face.icons[index]!.iconId = variant;
    for (const line of face.lines) line.text = line.text.replaceAll(original, variant);
    const reviewed = { ...first, attributeIcons: [{ index, key }] };

    expect(() => buildHeroStats(changed, dictionary, [first])).toThrow();
    const [card] = buildHeroStats(changed, dictionary, [reviewed]).cards;
    expect(card!.icons).toContainEqual(
      expect.objectContaining({
        iconId: variant,
        key,
        in_dictionary: false,
        approval: "card_position",
      }),
    );
    expect(card!.verification.reasons).not.toContain(`icon:${variant}`);
    expect(card!.life).toBe(first.life);
    expect(card!.dodge).toBe(first.dodge);
    expect(card!.speed).toBe(first.speed);

    if (key === "speed") {
      face.icons[index]!.bbox = [68, 2, 79, 12];
      expect(() => buildHeroStats(changed, dictionary, [reviewed])).toThrow(/移动栏/);
    } else {
      face.icons.push({ ...face.icons[index]! });
      expect(() => buildHeroStats(changed, dictionary, [reviewed])).toThrow(/唯一定位/);
    }
  });

  it("生成结果与提交 JSON 一致、可重复，raw 与词典保持不变", () => {
    const rawBefore = structuredClone(raw);
    const dictionaryBefore = structuredClone(dictionary);
    const coreFile = json("normalized/corebox/hero_stat.json");
    const coreOnly = {
      ...coreFile,
      sources: { ...coreFile.sources, raw: "extract/corebox/raw/hero_stat.json" },
      cards: coreFile.cards.filter(
        (c: { id: string }) =>
          !c.id.startsWith("hero_stat:warrens:") &&
          !c.id.startsWith("hero_stat:cove:") &&
          !c.id.startsWith("hero_stat:weald:") &&
          !c.id.startsWith("hero_stat:musketeer:"),
      ),
    };
    expect(
      loadNormalizedCorebox().hero_stat.cards.filter(
        (c) =>
          !c.id.startsWith("hero_stat:warrens:") &&
          !c.id.startsWith("hero_stat:cove:") &&
          !c.id.startsWith("hero_stat:weald:") &&
          !c.id.startsWith("hero_stat:musketeer:"),
      ),
    ).toEqual(built.cards);
    expect(buildHeroStats(raw, dictionary)).toEqual(coreOnly);
    expect(raw).toEqual(rawBefore);
    expect(dictionary).toEqual(dictionaryBefore);
  });
});
