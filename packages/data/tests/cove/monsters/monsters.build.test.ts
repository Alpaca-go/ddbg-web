import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
  buildCoveHigherMonsters,
  buildCoveLevelOneMonsters,
} from "../../../src/cove/monsters/monsters.build";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../src/cove/monsters/excluded-monsters";
import {
  loadNormalizedCoveHigherMonsters,
  loadNormalizedCoveLevelOneMonsters,
  loadNormalizedCoveNormalMonsters,
  writeNormalizedCoveNormalMonsters,
} from "../../../src/cove/write";

const root = new URL("../../../", import.meta.url);
const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(file, root), "utf8")) as unknown;

function input() {
  return {
    mediumRaw: rawFileSchema.parse(read("extract/extension/cove/raw/monster_medium.json")),
    largeRaw: rawFileSchema.parse(read("extract/extension/cove/raw/monster_large.json")),
    mediumParsed: read("extract/extension/cove/parsed/monster_medium.json"),
    largeParsed: read("extract/extension/cove/parsed/monster_large.json"),
    dictionary: iconDictionarySchema.parse(read("dictionary/icon-dictionary-v1.8.json")),
  };
}

if (process.env.WRITE_NORMALIZED === "1") {
  writeNormalizedCoveNormalMonsters();
}
const unifiedBuilt = loadNormalizedCoveNormalMonsters();
const built = loadNormalizedCoveLevelOneMonsters();
const higherBuilt = loadNormalizedCoveHigherMonsters();

function hasMonsterSkills(
  card: (typeof built)["monster_medium"]["cards"][number],
): card is Extract<(typeof built)["monster_medium"]["cards"][number], { skills: unknown }> {
  return "skills" in card;
}

const catalogedIds = () =>
  new Set<string>([
    ...COVE_LEVEL_ONE_MONSTER_IDENTITIES.map((entry) => entry.id),
    ...COVE_HIGHER_MONSTER_IDENTITIES.map((entry) => entry.id),
  ]);

describe("Cove I 级普通怪物规范化（内容包隔离）", () => {
  it("合并重建结果与提交的 monster_medium / monster_large 一致，来源仍指向 Cove", () => {
    for (const [name, file] of Object.entries(unifiedBuilt)) {
      expect(file).toEqual(read(`normalized/extension/cove/${name}.json`));
      expect(file.sources.raw).toBe(`extract/extension/cove/raw/${name}.json`);
      expect(file.sources.parsed).toBe(`extract/extension/cove/parsed/${name}.json`);
    }
  });

  it("纳入六张 I 级中型战斗卡，不含召唤物、Boss 或 II/III 级", () => {
    expect(built.monster_medium.cards).toHaveLength(COVE_LEVEL_ONE_MONSTER_IDENTITIES.length);
    expect(built.monster_medium.cards.flatMap((card) => card.pages)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ]);
    expect(built.monster_medium.cards.reduce((sum, card) => sum + card.copies, 0)).toBe(17);
    expect(built.monster_large.cards).toHaveLength(0);
    expect(new Set(built.monster_medium.cards.map((card) => card.id))).toEqual(
      new Set(COVE_LEVEL_ONE_MONSTER_IDENTITIES.map((entry) => entry.id)),
    );
  });

  it("印刷核准怪物资料：写入 life/speed/选招与技能数值，未核实图标保持停点", () => {
    const deep = built.monster_medium.cards.find((c) => c.id === "monster_medium:cove:p010");
    if (!deep || !hasMonsterSkills(deep)) throw new Error("Deep Stinger 缺失");
    expect(deep.life).toBe(7);
    expect(deep.speed).toBe(2);
    expect(deep.dodge).toBe(1);
    expect(deep.rules?.coveProfile).toBeDefined();
    expect(deep.skills[0]?.rules?.coveAttack).toMatchObject({
      name: "Shocker",
      crit: 1,
      criticalDamage: 2,
      acc: 10,
      damage: 1,
      range: 1,
    });
    for (const card of built.monster_medium.cards) {
      expect(card.level).toBe(1);
      expect(card.verification.unverified).toBe(true);
      expect(card.verification.reasons.length).toBeGreaterThan(0);
      expect("life" in card).toBe(true);
      if (!("skills" in card)) continue;
      expect(card.rules?.coveProfile).toBeDefined();
      for (const skill of card.skills) {
        expect(skill).not.toHaveProperty("annotation_damage");
        expect(skill.rules?.wealdAttack).toBeUndefined();
        expect(skill.rules?.coveAttack).toBeDefined();
      }
    }
  });

  it("raw 其余卡面均在排除登记或可审目录中可追溯", () => {
    const mediumRaw = rawFileSchema.parse(read("extract/extension/cove/raw/monster_medium.json"));
    const largeRaw = rawFileSchema.parse(read("extract/extension/cove/raw/monster_large.json"));
    const included = catalogedIds();
    const excluded = new Set<string>(COVE_MONSTER_CATALOG_EXCLUSIONS.map((entry) => entry.id));
    for (const card of [...mediumRaw.cards, ...largeRaw.cards]) {
      expect(included.has(card.id) || excluded.has(card.id), card.id).toBe(true);
    }
    expect(excluded.size).toBe(15);
  });

  it.each(["missing", "duplicate", "level", "name", "pages"])(
    "拒绝 %s 的已选中卡解析数据，不静默缩池",
    (mutation) => {
      const source = input();
      const cards = (source.mediumParsed as { cards: Record<string, unknown>[] }).cards;
      if (mutation === "missing") cards.shift();
      if (mutation === "duplicate") cards.push(structuredClone(cards[0]!));
      if (mutation === "level") cards[0]!.level = 2;
      if (mutation === "name") cards[0]!.name = "Ectoplasm";
      if (mutation === "pages") cards[0]!.pages = [1];
      expect(() => buildCoveLevelOneMonsters(source)).toThrow();
    },
  );
});

describe("Cove II／III 普通怪物资料目录（合入 monster_medium / monster_large）", () => {
  it("高等级卡已完整并入提交的 monster_medium / monster_large 文件", () => {
    for (const [name, file] of Object.entries(higherBuilt)) {
      const disk = read(`normalized/extension/cove/${name}.json`) as { cards: { id: string }[] };
      for (const card of file.cards) {
        expect(disk.cards.find((entry) => entry.id === card.id)).toEqual(card);
      }
      expect(file.sources.raw).toBe(`extract/extension/cove/raw/${name}.json`);
      expect(file.sources.parsed).toBe(`extract/extension/cove/parsed/${name}.json`);
    }
  });

  it("纳入 Uca Major II 与 Squiffy Ghast III，印张份数与印刷一致", () => {
    expect(higherBuilt.monster_medium.cards).toHaveLength(2);
    expect(higherBuilt.monster_large.cards).toHaveLength(2);
    const ucaRef = higherBuilt.monster_medium.cards.find(
      (c) => c.id === "monster_medium:cove:p018",
    )!;
    expect(ucaRef.level).toBe(2);
    expect(ucaRef.copies).toBe(2);
    expect(ucaRef.pages).toEqual([18, 19]);
    expect("card_kind" in ucaRef && ucaRef.card_kind).toBe("large_monster_reference");
    const squiffy = higherBuilt.monster_medium.cards.find(
      (c) => c.id === "monster_medium:cove:p020",
    )!;
    expect(squiffy.level).toBe(3);
    expect(squiffy.copies).toBe(3);
    expect(squiffy.pages).toEqual([20, 21, 22]);
    const ucaLarge = higherBuilt.monster_large.cards;
    expect(ucaLarge.map((c) => c.id).sort()).toEqual([
      "monster_large:cove:p001",
      "monster_large:cove:p002",
    ]);
    expect(ucaLarge.every((c) => c.level === 2 && c.name === "Uca Major")).toBe(true);
    expect(ucaLarge.reduce((sum, c) => sum + c.copies, 0)).toBe(2);
    expect(new Set(higherBuilt.monster_medium.cards.map((c) => c.id))).toEqual(
      new Set(
        COVE_HIGHER_MONSTER_IDENTITIES.filter((e) => e.id.startsWith("monster_medium:")).map(
          (e) => e.id,
        ),
      ),
    );
  });

  it("II/III 印刷核准：Uca Major 大型战斗卡与 Squiffy；参考卡不写战斗面", () => {
    const ucaRef = higherBuilt.monster_medium.cards.find(
      (c) => c.id === "monster_medium:cove:p018",
    )!;
    expect("card_kind" in ucaRef && ucaRef.card_kind).toBe("large_monster_reference");
    expect("rules" in ucaRef).toBe(false);
    const ucaCard = higherBuilt.monster_large.cards.find((c) => c.id === "monster_large:cove:p001");
    if (!ucaCard || !("skills" in ucaCard)) throw new Error("Uca Major large 缺失");
    const uca = ucaCard;
    expect(uca.life).toBe(39);
    expect(uca).toMatchObject({
      dodge: 1,
      speed: 1,
      innateProtection: true,
      stanceGroups: [
        {
          stances: ["aggressive", "defensive"],
          rollTable: [
            { min: 1, max: 5, skill: 1 },
            { min: 6, max: 10, skill: 2 },
          ],
        },
        { stances: ["ranged", "support"], skill: 1 },
      ],
      rules: { shuffleResist: true },
    });
    expect(uca.rules?.shuffleImmune).toBeUndefined();
    expect(uca.skills[1]?.rules?.coveAttack?.shuffle).toEqual({
      scope: "target",
      direction: "push",
      distance: 3,
    });
    const squiffyCard = higherBuilt.monster_medium.cards.find(
      (c) => c.id === "monster_medium:cove:p020",
    );
    if (!squiffyCard || !hasMonsterSkills(squiffyCard)) throw new Error("Squiffy 缺失");
    const squiffy = squiffyCard;
    expect(squiffy).toMatchObject({ life: 33, dodge: 4, speed: 3 });
    expect(squiffy.rules?.immunities).toEqual(["stun"]);
    for (const card of [...higherBuilt.monster_medium.cards, ...higherBuilt.monster_large.cards]) {
      if ("card_kind" in card && card.card_kind === "large_monster_reference") continue;
      expect(card.verification.unverified).toBe(true);
      expect(card.verification.reasons.length).toBeGreaterThan(0);
    }
    const levelOneIds = new Set(built.monster_medium.cards.map((c) => c.id));
    for (const card of higherBuilt.monster_medium.cards) {
      expect(levelOneIds.has(card.id)).toBe(false);
    }
  });

  it.each(["missing", "level"])("拒绝损坏的 II/III 选中集：%s", (mutation) => {
    const source = input();
    const cards = (source.mediumParsed as { cards: Record<string, unknown>[] }).cards;
    const target = cards.find((c) => c.id === "monster_medium:cove:p018")!;
    if (mutation === "missing") {
      const index = cards.indexOf(target);
      cards.splice(index, 1);
    }
    if (mutation === "level") target.level = 1;
    expect(() => buildCoveHigherMonsters(source)).toThrow();
  });
});
