import { describe, expect, it } from "vitest";
import { readPrintedTargets } from "../../../src/core/heroes/hero-skill";
import { readMonsterAttackView, resolveMonsterSkill } from "../../../src/shared/core/monster-skill";
import { buildWarrensLevelOneCombatCatalog } from "../../../src/warrens/monsters/monster-sources";

const cards = buildWarrensLevelOneCombatCatalog();
const byName = (name: string) => cards.find((card) => card.name === name)!;
const combat = {
  actor: { id: "monster", wounds: 0 },
  target: { id: "hero", side: "hero" as const, wounds: 0, dodge: 0, stress: 0 },
  areaDistance: 1,
  light: 5,
};

describe("Warrens I 级当地怪物战斗", () => {
  it("五种怪物与七个技能均通过通用攻击入口", () => {
    expect(cards).toHaveLength(5);
    expect(cards.flatMap((card) => card.skills)).toHaveLength(7);
    for (const card of cards) {
      for (const skill of card.skills) {
        expect(readMonsterAttackView(card, skill.slot).status).toBe("ready");
      }
    }
  });

  it("Wretch 命中可致病，Drummer 读取四个英雄目标", () => {
    const vomit = resolveMonsterSkill(byName("Swine Wretch"), 1, { ...combat, areaDistance: 2 }, 5);
    if (vomit.status === "refused") throw new Error(vomit.reason);
    expect(vomit).toMatchObject({
      status: "resolved",
      resolution: { outcome: "hit", targetDisease: true },
    });
    const drum = readMonsterAttackView(byName("Swine Drummer"), 1);
    expect(drum.status).toBe("ready");
    if (drum.status === "ready")
      expect(readPrintedTargets(drum.view)).toEqual({ kind: "exact", max: 4 });
  });

  it("Carrion Eater 对标记目标增加 3 点伤害与施加 Blight", () => {
    expect(
      resolveMonsterSkill(
        byName("Carrion Eater"),
        1,
        {
          ...combat,
          target: { ...combat.target, markStacks: 1 },
        },
        5,
      ),
    ).toMatchObject({
      status: "resolved",
      resolution: {
        outcome: "hit",
        damageDealt: 6,
        targetStatusEffects: [{ kind: "blight", amount: 1, duration: 3 }],
      },
    });
  });
});
