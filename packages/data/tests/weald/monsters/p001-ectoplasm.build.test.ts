import { expect, it } from "vitest";
import { monsterMediumCardSchema } from "../../../src/shared/extract/parsed";
import { buildWealdLevelOneMonsters } from "../../../src/weald/monsters/monsters.build";
import { loadNormalizedWealdLevelOneMonsters } from "../../../src/weald/write";
import { wealdLevelOneMonsterInput } from "../../helpers/weald-level-one-monster-input";

const built = loadNormalizedWealdLevelOneMonsters();

it("以本卡的位置核准抗性、射程与召唤同义图样，并从实印生成旧目录凭据", () => {
  const source = wealdLevelOneMonsterInput();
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
  const source = wealdLevelOneMonsterInput();
  const parsed = monsterMediumCardSchema.parse(source.mediumParsed.cards[0]);
  if (!("skills" in parsed)) throw new Error("缺少 Ectoplasm");
  const icon = source.mediumRaw.cards[0]!.faces.front.icons.find(
    (candidate) => candidate.iconId === parsed.resistances_icons[0],
  )!;
  icon.bbox = [23, 32, 27, 36];
  expect(() => buildWealdLevelOneMonsters(source)).toThrow("抗性或免疫栏漂移");
});

it.each(["位置", "数值"])("拒绝召唤行的%s漂移", (mutation) => {
  const source = wealdLevelOneMonsterInput();
  const parsed = monsterMediumCardSchema.parse(source.mediumParsed.cards[0]);
  if (!("skills" in parsed)) throw new Error("缺少 Ectoplasm");
  const skill = parsed.skills[1]!;
  const line = skill.effect_lines_raw[0]!;
  const moved = line.replace(/ (\{icon:[^}]+\}) 1 /, " 1 $1 ");
  const updated = mutation === "位置" ? moved : line.replace(" 1 ", " 2 ");
  skill.effect_lines_raw[0] = updated;
  skill.lines_raw[2] = updated;
  source.mediumParsed.cards[0] = parsed;
  expect(() => buildWealdLevelOneMonsters(source)).toThrow("技能卡面漂移");
});

it("保留 Ectoplasm 1–5/6–8/9–10 的人工更正", () => {
  const ectoplasm = built.monster_medium.cards[0]!;
  expect("skills" in ectoplasm && ectoplasm.stanceGroups?.[0]).toMatchObject({
    rollTable: [
      { min: 1, max: 5, skill: 1 },
      { min: 6, max: 8, skill: 2 },
      { min: 9, max: 10, skill: 3 },
    ],
  });
});
