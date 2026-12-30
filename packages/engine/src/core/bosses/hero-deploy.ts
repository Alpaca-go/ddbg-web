import type { BattleEntity } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonBattleCatalog, DungeonState } from "../../shared/dungeon/dungeon";
import { skillBelongsToFormalHero } from "../../shared/core/formal-roster-catalog";
import { ownedHeroSkills, questHeroSkillCount } from "../heroes/hero-loadout";
import { statusProjection } from "../../shared/core/status";
import {
  applyTemporarySkillUpgrades,
  restoreTemporarySkillUpgrades,
} from "../../shared/hamlet/temporary-skill-upgrades";

export function ownsBossLoadout(
  hero: DungeonState["heroes"][number],
  catalog: DungeonBattleCatalog,
) {
  const plans = hero.nextQuestSkillUpgrades;
  if (plans === undefined) return ownedHeroSkills(hero, catalog) !== null;
  if (
    !Array.isArray(plans) ||
    plans.some(
      (plan) =>
        !plan ||
        typeof plan.originalSkillId !== "string" ||
        typeof plan.temporarySkillId !== "string",
    )
  )
    return false;
  const restored = { ...hero, skillIds: restoreTemporarySkillUpgrades([hero])[0]!.skillIds ?? [] };
  if (!ownedHeroSkills(restored, catalog)) return false;
  const reapplied = applyTemporarySkillUpgrades([restored], catalog);
  const reappliedIds = "heroes" in reapplied ? reapplied.heroes[0]!.skillIds : undefined;
  return Boolean(
    reappliedIds &&
    reappliedIds.length === hero.skillIds?.length &&
    reappliedIds.every((id, index) => id === hero.skillIds![index]),
  );
}

export function buildBossHeroEntities(
  state: GameState,
  refuse: (message: string) => ApplyResult,
  areas: Record<NonNullable<BattleEntity["stance"]>, string>,
  label: string,
): BattleEntity[] | ApplyResult {
  const d = state.dungeon!;
  const { heroStats: stats, skills } = d.battleCatalog!;
  const heroes: BattleEntity[] = [];
  for (const hero of d.heroes) {
    const stat = stats.find((entry) => entry.id === hero.heroStatId);
    const selected = hero.skillIds?.map((id) => skills.find((skill) => skill.id === id));
    const slots = questHeroSkillCount(hero);
    if (
      !stat ||
      !stat.attributesVerified ||
      ![1, 2, 3].includes(stat.level) ||
      hero.level !== stat.level ||
      (hero.heroLevel !== undefined && hero.heroLevel !== stat.level) ||
      hero.life !== stat.life ||
      !hero.stance ||
      hero.dead ||
      hero.wounds === undefined ||
      !selected ||
      selected.length !== slots ||
      new Set(hero.skillIds).size !== slots ||
      selected.some(
        (skill) =>
          !skill ||
          !skillBelongsToFormalHero(stat.name ?? "", skill) ||
          ![1, 2, 3].includes(skill.level) ||
          skill.verification.unverified,
      ) ||
      !ownsBossLoadout(hero, d.battleCatalog!)
    )
      return refuse(`${hero.id} 缺少获批属性或有效装备技能，不能部署 ${label}`);
    heroes.push({
      ...hero.combat,
      diseaseId: hero.diseaseId ?? null,
      quirkIds: hero.quirkIds ?? [],
      ...(hero.deathReason ? { deathReason: hero.deathReason } : {}),
      id: hero.id,
      side: "hero",
      hero: stat.name,
      heroStatId: stat.id,
      heroLevel: stat.level,
      life: stat.life,
      skillIds: hero.skillIds!,
      stance: hero.stance,
      areaId: areas[hero.stance],
      wounds: hero.wounds,
      stress: hero.stress,
      dodge: stat.dodge,
      dead: false,
      guard: hero.combat?.guard ?? false,
      bleed: hero.combat?.bleed ?? [],
      blight: hero.combat?.blight ?? [],
      ...(hero.statusStacks
        ? {
            statusStacks: hero.statusStacks,
            ...statusProjection(hero.statusStacks, hero.combat?.innateProtection),
          }
        : {}),
      ...(hero.resolveTested === undefined ? {} : { resolveTested: hero.resolveTested }),
      ...(hero.resolveCardId === undefined ? {} : { resolveCardId: hero.resolveCardId }),
    });
  }
  return heroes;
}
