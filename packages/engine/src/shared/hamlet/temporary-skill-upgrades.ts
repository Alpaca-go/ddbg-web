import { skillBelongsToFormalHero } from "../core/formal-roster-catalog";
import type { DungeonState } from "../dungeon/dungeon";

type Hero = DungeonState["heroes"][number];

/** 出征时把原装备换成临时卡，计划保留供任务结束归还。 */
export function applyTemporarySkillUpgrades(
  heroes: readonly Hero[],
  catalog: NonNullable<DungeonState["battleCatalog"]>,
): { readonly heroes: readonly Hero[] } | { readonly reason: string } {
  const next: Hero[] = [];
  for (const hero of heroes) {
    const plans = hero.nextQuestSkillUpgrades;
    if (plans === undefined) {
      next.push(hero);
      continue;
    }
    if (
      !Array.isArray(plans) ||
      plans.some((u) => !u) ||
      new Set(plans.map((u) => u.originalSkillId)).size !== plans.length ||
      !Array.isArray(hero.skillIds) ||
      new Set(hero.skillIds).size !== hero.skillIds.length
    )
      return { reason: "铁匠临时技能计划无效，未出征" };
    let skillIds = [...hero.skillIds];
    for (const plan of plans) {
      const original = catalog.skills.find((s) => s.id === plan.originalSkillId);
      const temporary = catalog.skills.find((s) => s.id === plan.temporarySkillId);
      const stat = catalog.heroStats.find((s) => s.id === hero.heroStatId);
      if (
        !skillIds.includes(plan.originalSkillId) ||
        !original?.name ||
        !temporary ||
        temporary.verification.unverified ||
        temporary.name !== original.name ||
        !skillBelongsToFormalHero(stat?.name ?? "", temporary) ||
        !skillBelongsToFormalHero(stat?.name ?? "", original) ||
        ![2, 3].includes(temporary.level) ||
        temporary.level < original.level
      )
        return { reason: "临时技能卡缺失、未核实或与原卡不匹配，未出征" };
      skillIds = skillIds.map((id) => (id === plan.originalSkillId ? plan.temporarySkillId : id));
    }
    next.push({
      ...hero,
      skillIds,
      ...(hero.combat ? { combat: { ...hero.combat, skillIds } } : {}),
    });
  }
  return { heroes: next };
}

/** 任务结束归还当前计划中的原卡（可能已是Guild永久卡），并清除计划与未掷奖励骰字段。 */
export function restoreTemporarySkillUpgrades(heroes: readonly Hero[]): readonly Hero[] {
  return heroes.map((hero) => {
    const { nextQuestSkillUpgrades: plans, nextQuestProvisionDice: _dice, ...base } = hero;
    void _dice;
    let skillIds = hero.skillIds ? [...hero.skillIds] : hero.skillIds;
    if (plans?.length && skillIds) {
      for (const plan of plans) {
        if (skillIds.includes(plan.temporarySkillId))
          skillIds = skillIds.map((id) =>
            id === plan.temporarySkillId ? plan.originalSkillId : id,
          );
      }
    }
    return {
      ...base,
      ...(skillIds ? { skillIds } : {}),
      ...(hero.combat && skillIds ? { combat: { ...hero.combat, skillIds } } : {}),
    };
  });
}
