import { attachCoreMonsterAttacks } from "../../src/core/monsters/monster-attacks.build";
import { attachCoreOrdinaryMonsterHeader } from "../../src/core/monsters/ordinary-monster-headers.build";
import { buildMonsterMedium } from "../../src/shared/monsters/monsters.build";
import { createGlyphLookup } from "../../src/shared/icons";
import { readDataJson } from "../../src/shared/write-files";
import { loadGlyphMap, resolveGlyphEffect } from "../../src/shared/dictionary/glyph-map";
import { heroSkillFileSchema, monsterMediumFileSchema } from "../../src/shared/extract/parsed";
import type { NormalizedMonsterMediumCard } from "../../src/shared/schema";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { virtueById } from "../../src/core/hamlet/virtue-rules";
import { quirkById } from "../../src/core/hamlet/quirk-rules";
import { HERO_SKILL_BASE, heroSkillId } from "../../src/core/heroes/hero-registry";
import { rawFileSchema } from "../../src/shared/extract/raw";
import { loadNormalizedCorebox, writeNormalizedCorebox } from "../../src/write";

import {
  writeNormalizedWealdHigherMonsters,
  writeNormalizedWealdHigherQuests,
  writeNormalizedWealdLevelOneMonsters,
  writeNormalizedWealdLevelOneQuestCards,
  writeNormalizedWealdRooms,
  writeNormalizedWealdStygianRooms,
} from "../../src/weald/write";

if (process.env.WRITE_NORMALIZED === "1") {
  writeNormalizedCorebox();
  writeNormalizedWealdLevelOneQuestCards();
  writeNormalizedWealdHigherQuests();
  writeNormalizedWealdLevelOneMonsters();
  writeNormalizedWealdHigherMonsters();
  writeNormalizedWealdRooms();
  writeNormalizedWealdStygianRooms();
}

const NORMALIZED_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../normalized/corebox",
);

const FILES = [
  "hero_skill",
  "monster_medium",
  "monster_large",
  "trinket",
  "quirk",
  "virtue_affliction",
] as const;

const FORBIDDEN_KEYS = new Set(["crit_value", "acc_value", "hp", "hp_icon"]);

function walk(value: unknown, visit: (key: string, node: unknown) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      visit(key, nested);
      walk(nested, visit);
    }
  }
}

function iconsNamed(
  value: unknown,
  matches: (icon: {
    iconId?: string;
    key?: string | null;
    naming?: string;
    meaning_en?: string | null;
  }) => boolean,
): {
  iconId?: string;
  key?: string | null;
  naming?: string;
  meaning_en?: string | null;
}[] {
  const found: {
    iconId?: string;
    key?: string | null;
    naming?: string;
    meaning_en?: string | null;
  }[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!node || typeof node !== "object") return;
    if ("key" in node && "naming" in node) {
      const icon = node as {
        iconId?: string;
        key?: string | null;
        naming?: string;
        meaning_en?: string | null;
      };
      if (matches(icon)) found.push(icon);
    }
    for (const nested of Object.values(node)) visit(nested);
  };
  visit(value);
  return found;
}

const built = loadNormalizedCorebox();

describe("规范化核心盒", () => {
  it("英雄聚合来源逐卡对应 raw 与 parsed 的实体和印刷来源", () => {
    const readSource = (source: string) =>
      JSON.parse(readFileSync(path.resolve(NORMALIZED_ROOT, "../..", source), "utf8")) as unknown;
    const { hero_stat: stats, hero_skill: skills } = built;
    expect(readSource("normalized/corebox/hero_stat.json")).toEqual(stats);

    const rawStats = stats.sources.raw.flatMap((source) => {
      const { cards } = rawFileSchema.parse(readSource(source));
      expect(
        cards.some(({ id }) => stats.cards.some((card) => card.rawId === id)),
        source,
      ).toBe(true);
      return cards;
    });
    const statsByRawId = new Map(rawStats.map((card) => [card.id, card]));
    expect(statsByRawId.size).toBe(rawStats.length);
    for (const card of stats.cards) {
      const face = statsByRawId.get(card.rawId)!.faces[card.face]!;
      expect(card.source, card.id).toEqual({ file: face.file, page: face.page });
    }

    const rawSkills = new Map(
      skills.sources.raw
        .flatMap((source) => rawFileSchema.parse(readSource(source)).cards)
        .map((card) => [card.id, card.faces.front]),
    );
    const parsedSkills = skills.sources.parsed.flatMap(
      (source) => heroSkillFileSchema.parse(readSource(source)).cards,
    );
    const byCanonicalId = new Map(skills.cards.map((card) => [card.id, card]));
    expect(rawSkills.size).toBe(skills.cards.length);
    expect(parsedSkills).toHaveLength(skills.cards.length);
    for (const card of parsedSkills) {
      const hero = card.hero ?? "ABOMINATION";
      const page = card.pages[0]!;
      const id = heroSkillId(
        hero,
        hero === "MUSKETEER" ? HERO_SKILL_BASE.MUSKETEER + page - 1 : page,
      );
      const face = rawSkills.get(card.id)!;
      expect(byCanonicalId.get(id)?.source, id).toEqual({ file: face.file, page: face.page });
      byCanonicalId.delete(id);
    }
    expect(byCanonicalId.size).toBe(0);
  });

  it("与已提交的 JSON 一致，且不含 crit_value / acc_value / hp", () => {
    for (const name of FILES) {
      const file = built[name];
      const committed = JSON.parse(
        readFileSync(path.join(NORMALIZED_ROOT, `${name}.json`), "utf8"),
      ) as unknown;
      expect(committed).toEqual(file);
      const keys = new Set<string>();
      walk(file, (key) => keys.add(key));
      for (const forbidden of FORBIDDEN_KEYS) expect(keys.has(forbidden)).toBe(false);
    }
  });

  it("怪物用 life，大型参考卡没有 life", () => {
    for (const card of built.monster_large.cards) {
      expect(card.life).toBeGreaterThan(0);
      expect(card.life_icon).toEqual({ key: "life", naming: "confirmed" });
    }
    const references = built.monster_medium.cards.filter(
      (card) => "card_kind" in card && card.card_kind === "large_monster_reference",
    );
    expect(references).toHaveLength(4);
    for (const card of references) {
      expect("life" in card).toBe(false);
    }
    const fighters = built.monster_medium.cards.filter((card) => !("card_kind" in card));
    expect(fighters.length).toBeGreaterThan(0);
    for (const card of fighters) {
      if ("life" in card) expect(card.life).toBeGreaterThan(0);
    }
  });

  it("Abomination 变身卡的背面技能名可以和正面不同", () => {
    const transforms = built.hero_skill.cards.filter(
      (card) => "card_kind" in card && card.card_kind === "double_faced_skill",
    );
    expect(transforms).toHaveLength(3);
    for (const card of transforms) {
      if (!("back_face_skill" in card)) continue;
      expect(card.hero).toBeNull();
      expect(card.name).toBe("Transform to Beast");
      expect(card.back_face_skill.name).toBe("Transform to Human");
      expect(card.back_face_skill.name).not.toBe(card.name);
      expect(card.back_face_skill.level).toBe(card.level);
    }
  });

  it("Crit / Acc 旁边的数字用中性占位，不命名成伤害", () => {
    const smite = built.hero_skill.cards.find((card) => card.id === "hero_skill:core:h01:p001");
    expect(smite?.printed_labels).toEqual([
      { label: "Crit", raw: "Crit 0", value: 0 },
      { label: "Acc", raw: "Acc 9", value: 9 },
    ]);
    const beside = smite?.unlabeled_numbers.filter((item) => item.anchor.type === "printed_label");
    expect(beside).toEqual([
      { text: "13", numeric: 13, anchor: { type: "printed_label", label: "Crit" } },
      { text: "7", numeric: 7, anchor: { type: "printed_label", label: "Acc" } },
    ]);

    const bounty = built.hero_skill.cards.find((card) => card.id === "hero_skill:core:h03:p044");
    expect(bounty?.printed_labels).toContainEqual({ label: "Acc", raw: "Acc 1O", value: 10 });
    expect(
      bounty?.unlabeled_numbers.some(
        (item) => item.anchor.type === "printed_label" && item.anchor.label === "Acc",
      ),
    ).toBe(true);
  });

  it("pending_ 图标保持未验证，已合并图标用目标含义", () => {
    const pending = iconsNamed(
      built.hero_skill,
      (icon) => icon.key?.startsWith("pending_") === true,
    );
    for (const icon of pending) expect(icon.naming).toBe("unverified");
    const flare = built.hero_skill.cards.find((card) => card.id === "hero_skill:core:h08:p166");
    expect(flare?.verification.unverified).toBe(false);
    expect(flare?.rules?.rallyingFlare?.source).toBe("print_front");
    const dirk = built.hero_skill.cards.find((card) => card.id === "hero_skill:core:h06:p106");
    expect(dirk?.verification.unverified).toBe(false);

    const targetHero182 = loadGlyphMap().glyphs.find((g) => g.rank === 182)!.glyph;
    expect(resolveGlyphEffect(targetHero182)).toMatchObject({
      kind: "semantic",
      effect: { key: "target_hero" },
    });
    const merged = iconsNamed(built.virtue_affliction, (icon) => icon.key === "target_hero");
    expect(merged.length).toBeGreaterThan(0);
    for (const icon of merged) {
      expect(icon.naming).toBe("confirmed");
      expect(icon.key).toBe("target_hero");
    }
  });

  it("怪癖正负与美德／折磨角色来自已核准记录", () => {
    expect(built.quirk.cards).toHaveLength(35);
    expect(built.quirk.cards.filter((card) => card.polarity === "positive")).toHaveLength(17);
    expect(built.quirk.cards.filter((card) => card.polarity === "negative")).toHaveLength(18);
    for (const card of built.quirk.cards) {
      expect(card.source_front).toBe(
        "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_44x68_Quirks_FRONT.pdf",
      );
      expect(card.source_back.endsWith("Quirks_BACK.pdf")).toBe(true);
      expect(card.back_has_data).toBe(false);
      expect(quirkById(card.id)).toMatchObject({ name: card.name, polarity: card.polarity });
    }
    expect(built.quirk.cards.find((card) => card.name === "Photo Mania")?.polarity).toBe(
      "positive",
    );

    const virtues = ["Stalwart", "Courageous", "Focused", "Powerful", "Vigorous"];
    const afflictions = ["Fearful", "Selfish", "Masochistic", "Hopeless", "Irrational"];
    expect(built.virtue_affliction.cards).toHaveLength(10);
    expect(virtueById("Not A Card")).toBeNull();
    for (const card of built.virtue_affliction.cards) {
      const expected = virtues.includes(card.name)
        ? "virtue"
        : afflictions.includes(card.name)
          ? "affliction"
          : null;
      expect(expected).not.toBeNull();
      expect(card.role).toBe(expected);
      expect(virtueById(card.id)).toMatchObject({ name: card.name, role: card.role });
      expect(card.source_front).toBe(
        "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_44x68_virtue_afflictions_FRONT.pdf",
      );
      expect(card.source_back.endsWith("virtue_afflictions_BACK.pdf")).toBe(true);
      expect(card.back_has_data).toBe(false);
      expect(card.verification.reasons).not.toContain("role_not_printed");
      expect(card.verification.unverified).toBe(card.verification.reasons.length > 0);
    }

    const masochistic = built.virtue_affliction.cards.find((card) => card.name === "Masochistic");
    expect(masochistic?.verification).toEqual({
      unverified: false,
      reasons: [],
    });
    const irrational = built.virtue_affliction.cards.find((card) => card.name === "Irrational");
    expect(irrational?.verification).toEqual({
      unverified: false,
      reasons: [],
    });
    for (const name of [
      "Stalwart",
      "Courageous",
      "Focused",
      "Powerful",
      "Vigorous",
      "Fearful",
      "Selfish",
      "Hopeless",
    ]) {
      const card = built.virtue_affliction.cards.find((item) => item.name === name);
      expect(card?.verification).toEqual({ unverified: false, reasons: [] });
    }
  });

  it("monster_large rank 702 为 summon/confirmed，p017/p019 卡级 verified", () => {
    expect(built.monster_large.stats).toEqual({ cards: 20, verified: 20, unverified: 0 });
    for (const id of ["monster_large:p017", "monster_large:p019"] as const) {
      const card = built.monster_large.cards.find((entry) => entry.id === id);
      expect(card?.verification).toEqual({ unverified: false, reasons: [] });
    }
    const summon702 = loadGlyphMap().glyphs.find((g) => g.rank === 702)!.glyph;
    expect(resolveGlyphEffect(summon702)).toMatchObject({
      kind: "semantic",
      effect: { key: "summon" },
    });
    const summonIcons = iconsNamed(built.monster_large, (icon) => icon.key === "summon");
    expect(summonIcons.length).toBeGreaterThan(0);
    for (const icon of summonIcons) {
      expect(icon.naming).toBe("confirmed");
      expect(icon.key).toBe("summon");
    }
  });

  it("核心盒 38 张饰品 verification 与词典 v1.8 批一致", () => {
    expect(built.trinket.cards).toHaveLength(38);
    expect(built.trinket.stats.verified).toBe(38);
    expect(built.trinket.stats.unverified).toBe(0);
    for (const card of built.trinket.cards) {
      expect(card.verification).toEqual({ unverified: false, reasons: [] });
    }
    const byPage = new Map(built.trinket.cards.map((c) => [c.pages[0], c.id]));
    expect(byPage.get(9)).toBe("trinket:p009");
    expect(byPage.get(10)).toBe("trinket:p010");
    expect(byPage.get(12)).toBe("trinket:p012");
    expect(byPage.get(14)).toBe("trinket:p014");
  });
});

function prePublishCoreMedium(id: string): {
  card: Exclude<NormalizedMonsterMediumCard, { card_kind: "large_monster_reference" }>;
  raw: ReturnType<typeof rawFileSchema.parse>["cards"][number];
} {
  const rawFile = rawFileSchema.parse(readDataJson("extract/corebox/raw/monster_medium.json"));
  const parsedFile = monsterMediumFileSchema.parse(
    readDataJson("extract/corebox/parsed/monster_medium.json"),
  );
  const raw = rawFile.cards.find((item) => item.id === id)!;
  let captured: NormalizedMonsterMediumCard | undefined;
  buildMonsterMedium(parsedFile, rawFile, createGlyphLookup(), {
    sourceRoot: "extract/corebox",
    mapCatalog: (cards) => {
      const target = cards.find((item) => item.id === id);
      if (target) captured = structuredClone(target);
      return cards;
    },
  });
  if (!captured || !("skills" in captured)) throw new Error(`缺少 ${id}`);
  return { card: captured, raw };
}

it("Graveyard Slash 按技能位置接受未登记射程图样，拒绝可读伤害漂移", () => {
  const { card, raw } = prePublishCoreMedium("monster_medium:p001");
  const skill = card.skills[0]!;
  const range = skill.unlabeled_numbers[2]?.anchor;
  if (range?.type !== "beside_icon" || !range.left_icon) throw new Error("缺少射程位置");
  const replacement = createGlyphLookup().resolve("e".repeat(10));
  expect(replacement.naming).toBe("unverified");
  range.left_icon = replacement;
  for (const segment of skill.lines[0]!) {
    if (segment.type === "icon" && segment.icon.key === "range") segment.icon = replacement;
  }
  const placement = raw.faces.front.icons
    .filter(({ iconId }) => {
      const resolved = resolveGlyphEffect(iconId);
      return resolved.kind === "semantic" && resolved.effect.key === "range";
    })
    .sort((a, b) => a.bbox[1] - b.bbox[1])[0]!;
  placement.iconId = replacement.iconId;
  expect(attachCoreMonsterAttacks(card, raw).skills[0]?.rules).toEqual(
    built.monster_medium.cards.find((c) => c.id === card.id && "skills" in c) &&
      (
        built.monster_medium.cards.find((c) => c.id === card.id) as Exclude<
          NormalizedMonsterMediumCard,
          { card_kind: "large_monster_reference" }
        >
      ).skills[0]?.rules,
  );
  skill.unlabeled_numbers[1]!.numeric = 6;
  expect(() => attachCoreMonsterAttacks(card, raw)).toThrow("核心怪物技能卡面漂移");
});

it("Tempting Goblet 核对未登记图样与压力数值", () => {
  const { card, raw } = prePublishCoreMedium("monster_medium:p004");
  const skill = card.skills[0]!;
  expect(skill.unlabeled_numbers.map(({ numeric }) => numeric)).toEqual([5, 3, 2]);
  const replacement = createGlyphLookup().resolve("e".repeat(10));
  expect(replacement.naming).toBe("unverified");
  const placement = raw.faces.front.icons.find(({ iconId }) => {
    const resolved = resolveGlyphEffect(iconId);
    return resolved.kind === "semantic" && resolved.effect.key === "stress";
  })!;
  placement.iconId = replacement.iconId;
  for (const line of [skill.lines[2]!, skill.effect_lines[0]!]) {
    for (const part of line) {
      if (part.type === "icon" && part.icon.key === "stress") part.icon = replacement;
    }
  }
  const attached = attachCoreMonsterAttacks(card, raw);
  expect(attached.skills[0]?.rules).toEqual(
    (
      built.monster_medium.cards.find((c) => c.id === card.id) as Exclude<
        NormalizedMonsterMediumCard,
        { card_kind: "large_monster_reference" }
      >
    ).skills[0]?.rules,
  );
  const pending = {
    ...card,
    verification: { unverified: true, reasons: ["unverified_icon"] },
  };
  expect(attachCoreMonsterAttacks(pending, raw).verification).toEqual({
    unverified: false,
    reasons: [],
  });
  // 同一图样在背面出现时，正面技能核准不替背面消除待审状态。
  pending.back_icons = [...pending.back_icons, replacement];
  expect(attachCoreMonsterAttacks(pending, raw).verification).toEqual(pending.verification);
  const value = skill.effect_lines[0]!.at(-1)!;
  if (value.type !== "text") throw new Error("缺少压力数值");
  value.text = "+2";
  expect(() => attachCoreMonsterAttacks(card, raw)).toThrow(/p004 \/ 1/);
});

it("Bone Arbalist 按卡面位置核准 Quarrel 与 Bayonet Jab", () => {
  const published = built.monster_medium.cards.find((card) => card.id === "monster_medium:p007")!;
  if (!("skills" in published)) throw new Error("缺少 Bone Arbalist");
  expect(published.skills[0]?.rules).toMatchObject({
    coreAttack: {
      target: "Marked -> Furthest",
      range: 2,
      targets: 1,
      crit: 1,
      criticalDamage: 8,
      acc: 9,
      damage: 5,
    },
    damage: { lineIndex: 0, amount: 1, condition: "marked", source: "print_front" },
    effects: {
      signatures: ["{target_effects}{damage}+1vs{mark}"],
      effects: [{ type: "damageBonus", condition: "marked", amount: 1 }],
    },
  });
  expect(published.skills[1]?.rules).toMatchObject({
    coreAttack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 0,
      criticalDamage: 5,
      acc: 8,
      damage: 3,
    },
    effects: {
      signatures: ["{self_effects}Self{shuffle}Push1"],
      effects: [{ type: "shuffle", scope: "self", direction: "push", distance: 1 }],
    },
  });

  const { card: source, raw } = prePublishCoreMedium("monster_medium:p007");
  const replacement = createGlyphLookup().resolve("e".repeat(10));
  expect(replacement.naming).toBe("unverified");
  const placement = raw.faces.front.icons.find(({ iconId }) => {
    const resolved = resolveGlyphEffect(iconId);
    return resolved.kind === "semantic" && resolved.effect.key === "mark";
  })!;
  placement.iconId = replacement.iconId;
  for (const line of [source.skills[0]!.lines[2]!, source.skills[0]!.effect_lines[0]!]) {
    for (const part of line) {
      if (part.type === "icon" && part.icon.key === "mark") part.icon = replacement;
    }
  }
  expect(attachCoreMonsterAttacks(source, raw).skills[0]?.rules).toEqual(
    published.skills[0]?.rules,
  );

  const value = source.skills[0]!.effect_lines[0]!.find(
    (part) => part.type === "text" && part.text.includes("+1"),
  );
  if (value?.type !== "text") throw new Error("缺少 Quarrel 条件伤害数值");
  value.text = " +2 vs ";
  expect(() => attachCoreMonsterAttacks(source, raw)).toThrow(/p007 \/ 1/);
});

it("Bayonet Jab 复用提取的技能行，图样坐标变化时生成同样的规则", () => {
  const { card, raw } = prePublishCoreMedium("monster_medium:p007");
  const published = built.monster_medium.cards.find((item) => item.id === "monster_medium:p007")!;
  if (!("skills" in published)) throw new Error("缺少 Bone Arbalist");
  const placement = raw.faces.front.icons.find(({ iconId }) => {
    const resolved = resolveGlyphEffect(iconId);
    return resolved.kind === "semantic" && resolved.effect.key === "shuffle";
  })!;
  placement.bbox[1] -= 5;
  placement.bbox[3] -= 5;
  expect(attachCoreMonsterAttacks(card, raw).skills[1]?.rules).toEqual(published.skills[1]?.rules);

  card.skills[1]!.lines.pop();
  expect(() => attachCoreMonsterAttacks(card, raw)).toThrow(/p007 \/ 2/);
});

it("普通怪物头部只批准指定栏位的图样别名，并拒绝生命数值漂移", () => {
  const card = structuredClone(
    built.monster_medium.cards.find((entry) => entry.id === "monster_medium:p018")!,
  );
  if (!("skills" in card)) throw new Error("缺少 Cultist Brawler II");
  const raw = rawFileSchema
    .parse(readDataJson("extract/corebox/raw/monster_medium.json"))
    .cards.find((entry) => entry.id === card.id)!;
  const previousKey = card.resistances[0]!.key;
  // 表 B 未收录的占位指纹；只用于本测试替换同一抗性栏位。
  const alias = createGlyphLookup().resolve("e".repeat(10));
  const placement = raw.faces.front.icons.find(({ iconId, decor }) => {
    if (decor) return false;
    const resolved = resolveGlyphEffect(iconId);
    return resolved.kind === "semantic" && resolved.effect.key === previousKey;
  })!;
  placement.iconId = alias.iconId;
  card.resistances[0] = alias;
  card.verification = { unverified: true, reasons: ["unverified_icon"] };

  const verified = attachCoreOrdinaryMonsterHeader(card, raw);
  expect(verified.rules).toEqual(card.rules);
  expect(verified.dodge).toBe(card.dodge);
  expect(verified.verification.unverified).toBe(false);

  card.back_icons.push(alias);
  expect(attachCoreOrdinaryMonsterHeader(card, raw).verification).toEqual(card.verification);
  card.life += 1;
  expect(() => attachCoreOrdinaryMonsterHeader(card, raw)).toThrow(/Life/);
});

it("核心盒发布文件在临时目录重建后逐字节一致", () => {
  const output = mkdtempSync(path.join(tmpdir(), "ddbg-corebox-"));
  try {
    writeNormalizedCorebox(output);
    for (const file of readdirSync(output)) {
      expect(readFileSync(path.join(output, file), "utf8"), file).toBe(
        readFileSync(path.join(NORMALIZED_ROOT, file), "utf8"),
      );
    }
  } finally {
    rmSync(output, { recursive: true });
  }
});
