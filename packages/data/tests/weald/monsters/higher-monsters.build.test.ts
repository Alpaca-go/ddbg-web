import { mkdtempDisposableSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { buildWealdHigherMonsters } from "../../../src/weald/monsters/higher-monsters.build";
import { writeNormalizedWealdHigherMonsters } from "../../../src/weald/write";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createIconLookup } from "../../../src/shared/icons";
import { loadIconDictionary } from "../../../src/shared/dictionary/load";
import { readDataJson } from "../../../src/shared/write-files";
import { monsterLargeCardSchema } from "../../../src/shared/extract/parsed";

const GIANT = "monster_large:weald:p003";
const published = new URL(
  "../../../normalized/extension/weald/higher_monsters.json",
  import.meta.url,
);
function input() {
  const source = "extract/extension/weald";
  return {
    mediumRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_medium.json`)),
    largeRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_large.json`)),
    mediumParsed: readDataJson(`${source}/parsed/monster_medium.json`),
    largeParsed: readDataJson(`${source}/parsed/monster_large.json`) as {
      cards: Record<string, unknown>[];
    },
    lookup: createIconLookup(loadIconDictionary()),
  };
}

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWealdHigherMonsters();

it("R-263 独立目录重建逐字节一致", () => {
  using output = mkdtempDisposableSync(path.join(tmpdir(), "weald-higher-monsters-"));
  writeNormalizedWealdHigherMonsters(output.path);
  expect(readFileSync(path.join(output.path, "higher_monsters.json"), "utf8")).toBe(
    readFileSync(published, "utf8"),
  );
});

it("Giant 技能 1 的目标 Push 核准位置接受未登记同义图样", () => {
  const source = input();
  const raw = source.largeRaw.cards.find((card) => card.id === GIANT)!;
  const index = source.largeParsed.cards.findIndex((card) => card.id === GIANT);
  const parsed = monsterLargeCardSchema.parse(source.largeParsed.cards[index]);
  const effect = parsed.skills[0]!.effect_lines_raw[0]!;
  const original = [...effect.matchAll(/\{icon:([^}]+)\}/g)][1]![1]!;
  const replacement = "d".repeat(10);
  for (const entry of raw.faces.front.icons) {
    if (entry.iconId === original) entry.iconId = replacement;
  }
  source.largeParsed.cards[index] = JSON.parse(
    JSON.stringify(parsed).replaceAll(original, replacement),
  ) as Record<string, unknown>;
  expect(buildWealdHigherMonsters(source)).toEqual(JSON.parse(readFileSync(published, "utf8")));
});

it("Giant 技能 1 的位移距离印刷漂移会拒绝目录生成", () => {
  const source = input();
  const index = source.largeParsed.cards.findIndex((card) => card.id === GIANT);
  const parsed = monsterLargeCardSchema.parse(source.largeParsed.cards[index]);
  const skill = parsed.skills[0]!;
  expect(skill.effect_lines_raw[0]).toContain("Push 1");
  skill.effect_lines_raw[0] = skill.effect_lines_raw[0]!.replace("Push 1", "Push 2");
  skill.lines_raw[2] = skill.effect_lines_raw[0];
  source.largeParsed.cards[index] = parsed;
  expect(() => buildWealdHigherMonsters(source)).toThrow("R-263 技能卡面漂移");
});
