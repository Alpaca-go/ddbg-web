import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGlyphMap, resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createGlyphLookup, publishIcons, renderSemanticLines } from "../../../src/shared/icons";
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
const lookup = createGlyphLookup();
const built = buildHeroStats(raw, lookup);
const first = approvedHeroStats[0]!;
const isSemanticKey = (iconId: string, key: string) => {
  const resolved = resolveGlyphEffect(iconId);
  return resolved.kind === "semantic" && resolved.effect.key === key;
};
const rawIcon = (rawId: string, side: "front" | "back", index: number) =>
  raw.cards.find((c) => c.id === rawId)!.faces[side]!.icons[index]!.iconId;
const P003_FRONT_9 = rawIcon("hero_stat:p003", "front", 9);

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
    expect(resolveGlyphEffect(P003_FRONT_9)).toMatchObject({
      kind: "semantic",
      effect: { key: "bleed" },
    });
    expect(hellion.icons.some((i) => i.key === "bleed" && i.naming === "confirmed")).toBe(true);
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
      expect(() => buildHeroStats(changed, lookup)).toThrow("完整框漂移");
    }
  });
  it("只核获批 I 级 Buff 抗性栏；栏位漂移拒绝", () => {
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
        unverified: false,
        reasons: [],
      },
    });
    const changed = structuredClone(raw);
    const face = changed.cards.find((c) => c.id === "hero_stat:p001")!.faces.front!;
    const stunIconId = face.icons.find((i) => isSemanticKey(i.iconId, "stun"))!.iconId;
    const buffIconId = loadGlyphMap().glyphs.find(
      (i) => i.target === "buff" && i.status === "confirmed",
    )!.glyph;
    face.lines.find((l) => l.text === `{icon:${stunIconId}}`)!.text += ` {icon:${buffIconId}}`;
    expect(() => buildHeroStats(changed, lookup)).toThrow(/Buff.*漂移/);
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
    expect(built.cards.every((card) => !card.verification.unverified)).toBe(true);
  });

  it("只输出获批面，无映射不输出，不把 III 级背面或其他英雄补成默认数值", () => {
    expect(buildHeroStats(raw, lookup, []).cards).toEqual([]);
    expect(buildHeroStats(raw, lookup, [first]).cards).toEqual([built.cards[0]]);
    expect(built.cards.some((card) => card.rawId === "hero_stat:p011")).toBe(true);
    expect(
      built.cards.some((card) => card.rawId === "hero_stat:p002" && card.face === "back"),
    ).toBe(false);
    expect(() =>
      buildHeroStats(raw, lookup, [{ ...first, rawId: "hero_stat:p002", face: "back" }]),
    ).toThrow("卡背");
  });

  it("保留全部非装饰语义图标及语义文字行，拒绝不自洽的验证状态", () => {
    for (const card of built.cards) {
      const face = raw.cards.find((entry) => entry.id === card.rawId)!.faces[card.face]!;
      expect(card.lines).toEqual(
        renderSemanticLines(
          face.lines.map((line) => line.text),
          lookup,
        ),
      );
      expect(card.icons).toEqual(
        publishIcons(
          face.icons.filter((icon) => !icon.decor).map((icon) => lookup.resolve(icon.iconId)),
        ),
      );
      if (card.icons.some((icon) => icon.naming === "unverified")) {
        expect(card.verification.reasons).toContain("unverified_icon");
        expect(card.verification.unverified).toBe(true);
      }
    }
    expect(
      normalizedHeroStatCardSchema.safeParse(
        withLegacyId({
          ...built.cards[1]!,
          verification: { unverified: true, reasons: [] },
        }),
      ).success,
    ).toBe(false);
  });

  it("表 B 未收的新增图标原样保留 null / unverified，不给它命名", () => {
    const changed = structuredClone(raw);
    changed.cards[0]!.faces.front.icons.push({ iconId: "0".repeat(10), bbox: [1, 1, 2, 2] });
    const card = buildHeroStats(changed, lookup, [first]).cards[0]!;
    expect(card.icons.at(-1)).toEqual({
      key: null,
      naming: "unverified",
    });
    expect(card.verification).toEqual({ unverified: true, reasons: ["unverified_icon"] });
  });

  it("拒绝缺失 / 重复 raw、重复面、身份 / 文件 / 页码漂移与面交换", () => {
    const missing = { ...raw, cards: raw.cards.slice(1) };
    expect(() => buildHeroStats(missing, lookup)).toThrow("唯一存在");
    expect(() => buildHeroStats({ ...raw, cards: [...raw.cards, raw.cards[0]!] }, lookup)).toThrow(
      "唯一存在",
    );
    expect(() => buildHeroStats(raw, lookup, [first, first])).toThrow("重复");
    for (const patch of [
      { name: "Wrong" },
      { level: 2 },
      { face: "back" as const },
      { rawId: "hero_stat:p099" },
    ])
      expect(() => buildHeroStats(raw, lookup, [{ ...first, ...patch }])).toThrow();
    for (const patch of [{ file: "wrong.pdf" }, { page: 2 }]) {
      const changed = structuredClone(raw);
      Object.assign(changed.cards[0]!.faces.front, patch);
      expect(() => buildHeroStats(changed, lookup)).toThrow("身份漂移");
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
          buildHeroStats(raw, lookup, [{ ...first, [field]: value } as typeof first]),
        ).toThrow();
      expect(() => buildHeroStats(raw, lookup, [{ ...first, [field]: 99 }])).toThrow("冲突");
    }
    expect(() => buildHeroStats(raw, lookup, [{ ...first, life: 0 }])).toThrow();
    const changed = structuredClone(raw);
    changed.cards[0]!.faces.front.spans.find((span) => span.t === "17")!.t = "18";
    expect(() => buildHeroStats(changed, lookup)).toThrow("冲突");
    const lifeId = raw.cards[0]!.faces.front.icons.find((i) =>
      isSemanticKey(i.iconId, "life"),
    )!.iconId;
    const withdrawnLookup = {
      resolve: (id: string) =>
        id === lifeId
          ? { iconId: id, key: null, naming: "unverified" as const, artIgnore: false }
          : lookup.resolve(id),
    };
    expect(() => buildHeroStats(raw, withdrawnLookup)).toThrow("已确认图标");
  });

  it("在原属性位置接受同一已确认语义的不同图样", () => {
    const changed = structuredClone(raw);
    const face = changed.cards.find((card) => card.id === first.rawId)!.faces[first.face]!;
    const lifeId = face.icons.find((i) => isSemanticKey(i.iconId, "life"))!.iconId;
    const life = lookup.resolve(lifeId);
    const variant = "0".repeat(10);
    const variedLookup = {
      resolve: (id: string) => (id === variant ? { ...life, iconId: variant } : lookup.resolve(id)),
    };
    face.icons.find((icon) => icon.iconId === lifeId)!.iconId = variant;
    for (const line of face.lines) line.text = line.text.replaceAll(lifeId, variant);

    const [card] = buildHeroStats(changed, variedLookup, [first]).cards;
    expect(card).toMatchObject({
      life: first.life,
      dodge: first.dodge,
      speed: first.speed,
      attributesVerified: true,
    });
    expect(card!.icons).toContainEqual({ key: "life", naming: "confirmed" });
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

    expect(() => buildHeroStats(changed, lookup, [first])).toThrow();
    const [card] = buildHeroStats(changed, lookup, [reviewed]).cards;
    expect(card!.icons).toContainEqual({ key, naming: "confirmed" });
    expect(card!.verification.reasons).not.toContain("unverified_icon");
    expect(card!.life).toBe(first.life);
    expect(card!.dodge).toBe(first.dodge);
    expect(card!.speed).toBe(first.speed);

    if (key === "speed") {
      face.icons[index]!.bbox = [68, 2, 79, 12];
      expect(() => buildHeroStats(changed, lookup, [reviewed])).toThrow(/移动栏/);
    } else {
      face.icons.push({ ...face.icons[index]! });
      expect(() => buildHeroStats(changed, lookup, [reviewed])).toThrow(/唯一定位/);
    }
  });

  it("生成结果与提交 JSON 一致、可重复，raw 保持不变", () => {
    const rawBefore = structuredClone(raw);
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
    expect(buildHeroStats(raw, lookup)).toEqual(coreOnly);
    expect(raw).toEqual(rawBefore);
  });
});
