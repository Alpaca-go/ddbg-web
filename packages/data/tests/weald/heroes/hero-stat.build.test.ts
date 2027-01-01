import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  approvedWealdHeroStats,
  buildWealdHeroStats,
  wealdHeroStatCardSchema,
} from "../../../src/weald/heroes/hero-stat.build";
import { loadNormalizedCorebox } from "../../../src/core/write";
import { canonicalHeroStatCardSchema } from "../../../src/core/heroes/hero-stat";

const DATA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const json = (rel: string) => JSON.parse(readFileSync(path.join(DATA_ROOT, rel), "utf8"));

const raw = rawFileSchema.parse(json("extract/extension/weald/raw/hero_stat.json"));

it("Weald：六面获批 STAT 与 raw 一致", () => {
  const built = buildWealdHeroStats(raw);
  expect(built).toHaveLength(approvedWealdHeroStats.length);
  const cases: [string, number, number, number, number][] = [
    ["hero_stat:weald:h17:p034:front", 1, 11, 1, 2],
    ["hero_stat:weald:h17:p034:back", 2, 15, 2, 2],
    ["hero_stat:weald:h17:p035:front", 3, 19, 3, 2],
    ["hero_stat:weald:h16:p032:front", 1, 11, 1, 2],
    ["hero_stat:weald:h16:p032:back", 2, 15, 2, 2],
    ["hero_stat:weald:h16:p033:front", 3, 19, 3, 3],
  ];
  for (const [id, level, life, dodge, speed] of cases) {
    const card = built.find((c) => c.id === id)!;
    expect(card).toBeDefined();
    expect(card.level).toBe(level);
    expect(card.life).toBe(life);
    expect(card.dodge).toBe(dodge);
    expect(card.speed).toBe(speed);
    expect(canonicalHeroStatCardSchema.safeParse(card).success).toBe(true);
  }
  const file = loadNormalizedCorebox().hero_stat;
  const weald = file.cards.filter((c: { id: string }) => c.id.startsWith("hero_stat:weald:"));
  expect(built).toEqual(weald);
});

it("构建与发布都按 I 级卡号核对眩晕抗性，拒绝缺栏、换面和额外防御", () => {
  for (const card of buildWealdHeroStats(raw).filter((s) => s.level === 1)) {
    const defence = { resistances: ["stun"], immunities: [], source: "print_front" };
    expect(card.rules).toEqual({ conditionDefence: defence });
    for (const schema of [wealdHeroStatCardSchema, canonicalHeroStatCardSchema]) {
      expect(schema.safeParse(card).success).toBe(true);
      for (const patch of [
        { id: card.id.replace(":front", ":back") },
        { rules: {} },
        { rules: { conditionDefence: { ...defence, resistances: ["bleed"] } } },
        { rules: { conditionDefence: defence, higherConditionDefence: defence } },
      ])
        expect(schema.safeParse({ ...card, ...patch }).success).toBe(false);
    }
  }
});

it("免疫栏标题分隔线按印刷位置识别，移出标题的未知图样仍待审", () => {
  const changed = structuredClone(raw);
  const approved = approvedWealdHeroStats[0]!;
  const face = changed.cards.find(({ id }) => id === approved.rawId)!.faces[approved.face]!;
  const marker = face.icons.find(({ bbox }) => bbox[0] === 38.92 && bbox[1] === 126)!;
  const unseen = "0".repeat(10);
  marker.iconId = unseen;
  const render = () => buildWealdHeroStats(changed, undefined, [approved])[0]!;

  const card = render();
  expect(card.verification.reasons).not.toContain("unverified_icon");
  marker.bbox = [30, 126, 31.5, 144.77];
  expect(render().verification.reasons).toContain("unverified_icon");
});
