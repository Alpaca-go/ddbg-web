import { expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../data/src/core/write";
import { resolveMonsterAttackEffects } from "../../../src/core/heroes/hero-skill";
import { readMonsterAttackView } from "../../../src/shared/core/monster-skill";
import { stygianBossCritApplies } from "../../../src/core/bosses/stygian-boss-crit";

const data = loadNormalizedCorebox();
const card = data.monster_medium.cards.find((entry) => entry.id === "monster_medium:p001");
if (!card) throw new Error("缺少测试怪物卡");

it("R-036 / R37：只有 Stygian 的 Boss 卡吃 +1 Crit", () => {
  for (const id of [
    "monster_medium:p089",
    "monster_large:p005",
    "monster_medium:p092",
    "monster_large:p008",
    "monster_large:p014",
    "monster_large:p015",
    "monster_large:p016",
    "monster_large:p017",
    "monster_medium:p104",
    "monster_medium:p105",
    "monster_large:p018",
    "monster_large:p019",
    "monster_large:p020",
  ])
    expect(stygianBossCritApplies("stygian", id), id).toBe(true);
  for (const id of [
    "monster_large:weald:p010",
    "monster_large:weald:p011",
    "monster_large:weald:p012",
    "monster_medium:weald:p020",
    "monster_large:weald:p004",
    "monster_large:weald:p005",
    "monster_large:weald:p006",
    "monster_medium:weald:p021",
    "monster_medium:weald:p022",
    "monster_large:weald:p013",
    "monster_large:weald:p013:back",
    "monster_large:weald:p014",
    "monster_large:weald:p014:back",
    "monster_large:weald:p015",
    "monster_large:weald:p015:back",
  ])
    expect(stygianBossCritApplies("stygian", id), id).toBe(true);
  for (const id of [
    "monster_large:cove:p003",
    "monster_large:cove:p004",
    "monster_large:cove:p005",
    "monster_large:cove:p006",
    "monster_large:cove:p007",
    "monster_large:cove:p008",
    "monster_large:cove:p009",
    "monster_large:cove:p010",
    "monster_large:cove:p011",
  ])
    expect(stygianBossCritApplies("stygian", id), id).toBe(true);
  for (const id of [
    "monster_medium:cove:p007",
    "monster_medium:cove:p013",
    "monster_medium:cove:p004",
    "monster_medium:cove:p016",
    "monster_medium:cove:p001",
    "monster_medium:cove:p020",
  ])
    expect(stygianBossCritApplies("stygian", id), id).toBe(false);
  for (const id of [
    "monster_medium:p106",
    "monster_medium:p109",
    "monster_large:p011",
    "monster_large:weald:p007",
    "monster_large:weald:p008",
    "monster_large:weald:p009",
    "monster_medium:weald:p023",
    "monster_medium:weald:p024",
    "monster_medium:weald:p025",
    "monster_medium:cove:p023",
    "monster_medium:cove:p025",
    "monster_medium:cove:p027",
    "monster_medium:cove:p029",
    "monster_medium:cove:p030",
    "monster_medium:cove:p031",
  ])
    expect(stygianBossCritApplies("stygian", id), id).toBe(false);
  expect(stygianBossCritApplies("standard", "monster_medium:p089")).toBe(false);
  expect(stygianBossCritApplies("radiant", "monster_medium:p089")).toBe(false);
});

it("+1 Crit 把同一骰面从命中推成暴击", () => {
  const attack = readMonsterAttackView(card as never, 1);
  if (attack.status !== "ready") throw new Error(attack.reason);
  const combat = {
    actor: { id: "m", wounds: 0 },
    target: {
      id: "h",
      side: "hero" as const,
      wounds: 0,
      stress: 0,
      dodge: 0,
      statusStacks: [],
    },
    areaDistance: 1,
    light: 5,
    targetAreaLower: false,
    guardedHeroOmitted: false,
    untargetedHeroesBesideTarget: [],
  };
  expect(resolveMonsterAttackEffects(attack.view, combat, 2).resolution.outcome).toBe("hit");
  expect(
    resolveMonsterAttackEffects(attack.view, { ...combat, stygianBossCrit: true }, 2).resolution
      .outcome,
  ).toBe("crit");
});
