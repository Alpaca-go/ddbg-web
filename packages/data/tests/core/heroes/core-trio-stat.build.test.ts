import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { buildHeroStats } from "../../../src/core/heroes/hero-stat.build";
import { readHigherHeroDefence } from "../../../src/core/heroes/hero-higher-defence";

const json = (path: string) =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
const raw = rawFileSchema.parse(json("extract/corebox/raw/hero_stat.json"));
const dictionary = iconDictionarySchema.parse(json("dictionary/icon-dictionary-v1.8.json"));
const built = buildHeroStats(raw, dictionary);
const isSemanticKey = (iconId: string, key: string) => {
  const resolved = resolveGlyphEffect(iconId);
  return resolved.kind === "semantic" && resolved.effect.key === key;
};

const PRINT_FACES = [
  ["hero_stat:p011", "front", "JESTER", "I", 10, 2, 3],
  ["hero_stat:p011", "back", "JESTER", "II", 14, 3, 3],
  ["hero_stat:p012", "front", "JESTER", "III", 18, 4, 3],
  ["hero_stat:p015", "front", "ARBALEST", "I", 14, 0, 1],
  ["hero_stat:p015", "back", "ARBALEST", "II", 19, 1, 1],
  ["hero_stat:p016", "front", "ARBALEST", "III", 24, 2, 2],
  ["hero_stat:p021", "front", "ABOMINATION", "I", 13, 1, 2],
  ["hero_stat:p022", "front", "ABOMINATION", "II", 18, 2, 3],
  ["hero_stat:p023", "front", "ABOMINATION", "III", 23, 3, 3],
] as const;

function face(rawId: string, side: "front" | "back") {
  const card = raw.cards.find((c) => c.id === rawId)!;
  return card.faces[side]!;
}

function printedNumber(f: NonNullable<ReturnType<typeof face>>, key: "life" | "dodge") {
  const placements = f.icons.filter((i) => isSemanticKey(i.iconId, key) && !i.decor);
  expect(placements).toHaveLength(1);
  const [left, top, right, bottom] = placements[0]!.bbox;
  const numbers = f.spans.filter((span) => {
    const x = (span.bbox[0] + span.bbox[2]) / 2;
    const y = (span.bbox[1] + span.bbox[3]) / 2;
    return /^\d+$/.test(span.t) && x >= left && x <= right && y >= top && y <= bottom;
  });
  expect(numbers).toHaveLength(1);
  return Number(numbers[0]!.t);
}

function speedCount(f: NonNullable<ReturnType<typeof face>>) {
  const life = f.icons.find((i) => isSemanticKey(i.iconId, "life") && !i.decor)!;
  const [, top, right, bottom] = life.bbox;
  return f.icons.filter((icon) => {
    const y = (icon.bbox[1] + icon.bbox[3]) / 2;
    return (
      isSemanticKey(icon.iconId, "speed") &&
      !icon.decor &&
      icon.bbox[0] >= right &&
      y >= top &&
      y <= bottom
    );
  }).length;
}

it("印刷 raw 九面 Life/Dodge/Speed 与身份交叉核实；入库 attributesVerified（2026-10-24）", () => {
  for (const [rawId, side, name, levelMark, life, dodge, speed] of PRINT_FACES) {
    const f = face(rawId, side);
    expect(f.spans.some((s) => s.t === name)).toBe(true);
    expect(f.spans.some((s) => s.t === levelMark)).toBe(true);
    expect(printedNumber(f, "life")).toBe(life);
    expect(printedNumber(f, "dodge")).toBe(dodge);
    expect(speedCount(f)).toBe(speed);
  }
  const trio = built.cards.filter((c) => ["JESTER", "ARBALEST", "ABOMINATION"].includes(c.name));
  expect(trio).toHaveLength(9);
  expect(trio.every((c) => c.attributesVerified)).toBe(true);
  expect(built.cards).toHaveLength(33);
});

it("九面限定 I 级 / 高等级防御与印刷一致；Jester II/III 补录抗性", () => {
  expect(
    built.cards
      .filter((c) => c.name === "JESTER")
      .map((c) => [
        c.id,
        c.rules?.conditionDefence?.resistances ?? null,
        readHigherHeroDefence(c)?.resistances ?? null,
      ]),
  ).toEqual([
    ["hero_stat:core:h06:p011:front", ["debuff"], null],
    ["hero_stat:core:h06:p011:back", null, ["debuff", "bleed"]],
    ["hero_stat:core:h06:p012:front", null, ["debuff", "bleed", "blight"]],
  ]);
  expect(
    built.cards
      .filter((c) => c.name === "ARBALEST")
      .map((c) => [
        c.id,
        c.rules?.conditionDefence?.resistances ?? null,
        readHigherHeroDefence(c)?.resistances ?? null,
        readHigherHeroDefence(c)?.immunities ?? null,
      ]),
  ).toEqual([
    ["hero_stat:core:h08:p015:front", null, ["shuffle"], []],
    ["hero_stat:core:h08:p015:back", null, ["stun", "shuffle"], []],
    ["hero_stat:core:h08:p016:front", null, ["stun"], ["shuffle"]],
  ]);
  expect(
    built.cards
      .filter((c) => c.name === "ABOMINATION")
      .map((c) => [
        c.id,
        c.rules?.conditionDefence?.resistances ?? null,
        readHigherHeroDefence(c)?.resistances ?? null,
        readHigherHeroDefence(c)?.immunities ?? null,
      ]),
  ).toEqual([
    ["hero_stat:core:h11:p021:front", ["blight"], null, null],
    ["hero_stat:core:h11:p022:front", null, ["stun", "blight"], []],
    ["hero_stat:core:h11:p023:front", null, ["stun"], ["blight"]],
  ]);
});

it("与 committed normalized 快照一致", () => {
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
});
