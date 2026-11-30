import { mkdtempDisposableSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { CRONE_CARD_ID } from "../../../src/weald/monsters/crone";
import { verifyCronePrint } from "../../../src/weald/monsters/crone.build";
import { createIconLookup } from "../../../src/shared/icons";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { monsterMediumCardSchema } from "../../../src/shared/extract/parsed";
import { buildWealdLevelOneMonsters } from "../../../src/weald/monsters/monsters.build";
import {
  loadNormalizedWealdLevelOneMonsters,
  writeNormalizedWealdLevelOneMonsters,
} from "../../../src/weald/write";

const root = new URL("../../../", import.meta.url);
const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(file, root), "utf8")) as unknown;
function input() {
  return {
    mediumRaw: rawFileSchema.parse(read("extract/extension/weald/raw/monster_medium.json")),
    largeRaw: rawFileSchema.parse(read("extract/extension/weald/raw/monster_large.json")),
    mediumParsed: read("extract/extension/weald/parsed/monster_medium.json") as {
      cards: Record<string, unknown>[];
    },
    largeParsed: read("extract/extension/weald/parsed/monster_large.json"),
    dictionary: iconDictionarySchema.parse(read("dictionary/icon-dictionary-v1.8.json")),
  };
}

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWealdLevelOneMonsters();
const built = loadNormalizedWealdLevelOneMonsters();

describe("Weald I 级普通怪物规范化（W3 / 核心 R24 / Q-186）", () => {
  it("重建结果与提交文件一致，来源仍指向 Weald", () => {
    for (const [name, file] of Object.entries(built)) {
      expect(file).toEqual(read(`normalized/extension/weald/${name}.json`));
      expect(file.sources.raw).toBe(`extract/extension/weald/raw/${name}.json`);
      expect(file.sources.parsed).toBe(`extract/extension/weald/parsed/${name}.json`);
    }
  });

  it("在临时目录重建两个发布文件，逐字节与基线相同", () => {
    using output = mkdtempDisposableSync(path.join(tmpdir(), "weald-monsters-"));
    writeNormalizedWealdLevelOneMonsters(output.path);
    expect(readdirSync(output.path)).toEqual(["monster_large.json", "monster_medium.json"]);
    for (const name of readdirSync(output.path)) {
      expect(readFileSync(path.join(output.path, name), "utf8")).toBe(
        readFileSync(new URL(`normalized/extension/weald/${name}`, root), "utf8"),
      );
    }
  });

  it("以本卡的位置核准抗性、射程与召唤同义图样，并从实印生成旧目录凭据", () => {
    const source = input();
    const raw = source.mediumRaw.cards[0]!;
    const parsed = monsterMediumCardSchema.parse(source.mediumParsed.cards[0]);
    if (!parsed || !("skills" in parsed)) throw new Error("缺少 Ectoplasm");
    const [slime, cytokinesis] = parsed.skills;
    const resistance = parsed.resistances_icons[0]!;
    const range = slime!.unlabeled_numbers[0]!.left_icon!;
    const summon = Array.from(
      cytokinesis!.effect_lines_raw[0]!.matchAll(/\{icon:([^}]+)\}/g),
    )[1]![1]!;
    const variants = new Map([
      [resistance, "a".repeat(10)],
      [range, "b".repeat(10)],
      [summon, "c".repeat(10)],
    ]);
    for (const icon of raw.faces.front.icons) {
      icon.iconId = variants.get(icon.iconId) ?? icon.iconId;
    }
    let updated = JSON.stringify(parsed);
    for (const [original, replacement] of variants) {
      updated = updated.replaceAll(original, replacement);
    }
    source.mediumParsed.cards[0] = JSON.parse(updated) as Record<string, unknown>;

    const original = built.monster_medium.cards[0]!;
    const result = buildWealdLevelOneMonsters(source).monster_medium.cards[0]!;
    if (!("skills" in original) || !("skills" in result)) throw new Error("缺少 Ectoplasm");
    expect(result.verification.unverified).toBe(true);
    expect(result.rules?.wealdProfile).toEqual({
      ...original.rules?.wealdProfile,
      resistanceIcon: variants.get(resistance),
    });
    expect(result.skills[0]?.rules).toEqual(original.skills[0]?.rules);
    expect(result.skills[1]?.rules?.wealdAttack).toEqual({
      ...original.skills[1]?.rules?.wealdAttack,
      effectSignatures: [
        original.skills[1]!.rules!.wealdAttack!.effectSignatures![0]!.replace(
          summon,
          variants.get(summon)!,
        ),
      ],
    });
  });

  it("拒绝本卡抗性图样移出核准栏位", () => {
    const source = input();
    const parsed = monsterMediumCardSchema.parse(source.mediumParsed.cards[0]);
    if (!("skills" in parsed)) throw new Error("缺少 Ectoplasm");
    const icon = source.mediumRaw.cards[0]!.faces.front.icons.find(
      (candidate) => candidate.iconId === parsed.resistances_icons[0],
    )!;
    icon.bbox = [23, 32, 27, 36];
    expect(() => buildWealdLevelOneMonsters(source)).toThrow("R-232 抗性或免疫栏漂移");
  });

  it.each(["位置", "数值"])("拒绝召唤行的%s漂移", (mutation) => {
    const source = input();
    const parsed = monsterMediumCardSchema.parse(source.mediumParsed.cards[0]);
    if (!("skills" in parsed)) throw new Error("缺少 Ectoplasm");
    const skill = parsed.skills[1]!;
    const line = skill.effect_lines_raw[0]!;
    const moved = line.replace(/ (\{icon:[^}]+\}) 1 /, " 1 $1 ");
    const updated = mutation === "位置" ? moved : line.replace(" 1 ", " 2 ");
    skill.effect_lines_raw[0] = updated;
    skill.lines_raw[2] = updated;
    source.mediumParsed.cards[0] = parsed;
    expect(() => buildWealdLevelOneMonsters(source)).toThrow("R-230 技能卡面漂移");
  });

  it("R-253 按正面核对 Crone 三招，纯效果招拒绝多出 Acc", () => {
    const source = input();
    const raw = source.mediumRaw.cards.find((card) => card.id === CRONE_CARD_ID)!;
    const parsed = monsterMediumCardSchema.parse(
      source.mediumParsed.cards.find((card) => card.id === CRONE_CARD_ID),
    );
    if (!("skills" in parsed)) throw new Error("缺少 Crone 战斗技能");
    const lookup = createIconLookup(source.dictionary);
    expect(() => verifyCronePrint(raw, parsed, lookup)).not.toThrow();
    parsed.skills[2]!.acc = 9;
    expect(() => verifyCronePrint(raw, parsed, lookup)).toThrow("R-253 技能卡面漂移");
  });

  it("保留 14 张牌堆卡与两张大型战斗卡，不把 Boss、召唤专属或高等级卡混入", () => {
    expect(built.monster_medium.cards.flatMap((card) => card.pages)).toEqual(
      Array.from({ length: 14 }, (_, i) => i + 1),
    );
    expect(built.monster_medium.cards.reduce((sum, card) => sum + card.copies, 0)).toBe(14);
    expect(built.monster_large.cards).toHaveLength(1);
    expect(built.monster_large.cards[0]?.pages).toEqual([1, 2]);
    expect(new Set(built.monster_medium.cards.map((card) => card.name))).toEqual(
      new Set([
        "Ectoplasm",
        "Large Ectoplasm",
        "Rabid Gnasher",
        "Fungal Scratcher",
        "Fungal Artillery",
      ]),
    );
    const references = built.monster_medium.cards.filter((card) => "card_kind" in card);
    expect(references.map((card) => card.pages)).toEqual([[4], [5]]);
    for (const reference of references) expect("life" in reference).toBe(false);
  });

  it("转录 Life 与 R-230 已确认字段，保留抗性/免疫及其他未审图标的停点", () => {
    const cards = [...built.monster_medium.cards, ...built.monster_large.cards];
    expect(cards.filter((card) => "life" in card).map((card) => [card.name, card.life])).toEqual([
      ["Ectoplasm", 6],
      ["Rabid Gnasher", 7],
      ["Fungal Scratcher", 14],
      ["Fungal Artillery", 9],
      ["Large Ectoplasm", 22],
    ]);
    for (const card of cards) {
      expect(card.level).toBe(1);
      expect(card.verification.unverified).toBe(true);
      expect(card.verification.reasons.length).toBeGreaterThan(0);
      if (!("skills" in card)) continue;
      expect(card.rules?.wealdProfile?.ruling).toBe("R-232");
      expect(card.rules?.wealdProfile?.immunities).toEqual([]);
      expect(card.speed).toBeGreaterThan(0);
      expect(card.stanceGroups).toBeDefined();
      for (const skill of card.skills) {
        expect(skill).not.toHaveProperty("annotation_damage");
        expect(skill).not.toHaveProperty("annotation_range");
        expect(skill).not.toHaveProperty("annotation_monster_effects");
        expect(skill.rules?.wealdAttack?.ruling).toBe("R-230");
      }
    }
  });

  it("保留 Ectoplasm 1–5/6–8/9–10 与 Artillery Dodge 1 的人工更正", () => {
    const ectoplasm = built.monster_medium.cards[0]!;
    expect("skills" in ectoplasm && ectoplasm.stanceGroups?.[0]).toMatchObject({
      rollTable: [
        { min: 1, max: 5, skill: 1 },
        { min: 6, max: 8, skill: 2 },
        { min: 9, max: 10, skill: 3 },
      ],
    });
    const artillery = built.monster_medium.cards.find((card) => card.name === "Fungal Artillery")!;
    expect("skills" in artillery && artillery.dodge).toBe(1);
  });

  it.each(["missing", "duplicate", "level", "name", "pages", "life"])(
    "拒绝 %s 的已选卡解析数据，不静默缩池",
    (mutation) => {
      const source = input();
      const cards = source.mediumParsed.cards;
      if (mutation === "missing") cards.shift();
      if (mutation === "duplicate") cards.push(structuredClone(cards[0]!));
      if (mutation === "level") cards[0]!.level = 2;
      if (mutation === "name") cards[0]!.name = "Brigand Matchman";
      if (mutation === "pages") cards[0]!.pages = [1];
      if (mutation === "life") delete cards[0]!.hp;
      expect(() => buildWealdLevelOneMonsters(source)).toThrow();
    },
  );

  it("拒绝把核心卡来源套到 Weald，以及不同页码的背面", () => {
    const source = input();
    source.mediumRaw.cards[0]!.faces.front.file = "02_DD_CARDS_COREBOX/monster.pdf";
    expect(() => buildWealdLevelOneMonsters(source)).toThrow();
    const mismatched = input();
    mismatched.mediumRaw.cards[0]!.faces.back!.page = 2;
    expect(() => buildWealdLevelOneMonsters(mismatched)).toThrow();
    const parsedSource = input();
    Object.assign(parsedSource.mediumParsed, { source: "raw/corebox/monster_medium.json" });
    expect(() => buildWealdLevelOneMonsters(parsedSource)).toThrow();
    const missingLargeCopy = input();
    missingLargeCopy.largeRaw.cards[0]!.pages = [1];
    missingLargeCopy.largeRaw.cards[0]!.copies = 1;
    expect(() => buildWealdLevelOneMonsters(missingLargeCopy)).toThrow();
  });
});
