import { describe, expect, it } from "vitest";
import type {
  NormalizedMonsterLargeCard,
  NormalizedMonsterMediumCard,
} from "../../../src/shared/schema";
import { WARRENS_MONSTER_ATTACK_RULES } from "../../../src/warrens/monsters/monster-rules";
import { WARRENS_MONSTER_PROFILES } from "../../../src/warrens/monsters/monster-profiles";
import { loadNormalizedWarrensNormalMonsters } from "../../../src/warrens/write";

const built = loadNormalizedWarrensNormalMonsters();

type WarrensCombatCard =
  Extract<NormalizedMonsterMediumCard, { skills: unknown }> | NormalizedMonsterLargeCard;

describe("Warrens 怪物技能审阅稿接线", () => {
  it("每张战斗卡技能均挂载 warrensAttack，数值与核准表一致", () => {
    const combat: WarrensCombatCard[] = [
      ...built.monster_medium.cards.filter(
        (c): c is WarrensCombatCard => "skills" in c && !("card_kind" in c),
      ),
      ...built.monster_large.cards,
    ];
    for (const card of combat) {
      expect(card.rules?.warrensProfile?.cardId).toBe(card.id);
      for (const skill of card.skills) {
        const rule = WARRENS_MONSTER_ATTACK_RULES.find(
          (entry) => entry.cardId === card.id && entry.slot === skill.slot,
        );
        const attached = skill.rules?.warrensAttack;
        expect(attached).toEqual(rule);
        expect(skill.target).toBe(rule?.target);
      }
    }
  });

  it("Swinetaur / Swine Skiver 选招 dice 与 Kyries 选招审阅稿一致", () => {
    const swinetaur = WARRENS_MONSTER_PROFILES.find(
      (p) => p.cardId === "monster_large:warrens:p001",
    );
    const skiver = WARRENS_MONSTER_PROFILES.find((p) => p.cardId === "monster_medium:warrens:p018");
    expect(swinetaur?.stanceGroups).toEqual([
      { stances: ["aggressive", "defensive"], skill: 3 },
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ]);
    expect(skiver?.stanceGroups).toEqual([
      { stances: ["aggressive"], skill: 3 },
      {
        stances: ["defensive"],
        rollTable: [
          { min: 1, max: 4, skill: 1 },
          { min: 5, max: 8, skill: 2 },
          { min: 9, max: 10, skill: 3 },
        ],
      },
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ]);
  });

  it("Large Carrion Eater 使用 large p008 战斗卡，不含 M p016 参考页技能", () => {
    const large = built.monster_large.cards.find((c) => c.id === "monster_large:warrens:p008");
    expect(large?.name).toBe("Large Carrion Eater");
    expect(large?.skills.map((s) => s.name)).toEqual(["Weaken Prey", "Tentacle Devour"]);
    const reference = built.monster_medium.cards.find(
      (c) => c.id === "monster_medium:warrens:p016",
    );
    expect(reference && "card_kind" in reference).toBe(true);
  });
});
