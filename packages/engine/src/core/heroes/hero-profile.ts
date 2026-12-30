import { restoreTemporarySkillUpgrades } from "../../shared/hamlet/temporary-skill-upgrades";
import type { GameState } from "../../shared/core/command";
import { lightHeroDodgeBonus, trapReflexModifiers } from "../../shared/core/hero-dodge";
import { applyPackHeroSpeedModifiers } from "../../shared/core/pack-hooks";
import { readHeroPassiveDefence } from "../../shared/battle/battle-skill-status";
import { speedModifiers, dodgeModifiers } from "../../shared/trinkets/trinket-reactions";
import { heroMovePathLimit } from "../../shared/battle/battle-hero-movement";
import { guildPrices } from "../../shared/hamlet/hamlet-guild";
import { ownedHeroSkills, heroSkillSlotCount, heroTrinketSlotCount } from "./hero-loadout";
import { skillBelongsToFormalHero } from "../../shared/core/formal-roster-catalog";

function defences(data: ReturnType<typeof readHeroPassiveDefence>) {
  if (!data) return;
  return {
    resistances: [...data.resistances, ...(data.shuffleResistant ? ["shuffle"] : [])],
    immunities: [
      ...data.immunities,
      ...(data.shuffleImmune ? ["shuffle"] : []),
      ...(data.diseaseImmune ? ["disease"] : []),
    ],
  };
}

/** 只读角色资料。常驻数值、当前区域效果与有条件的反应分开返回，不代替命令可用性校验。 */
export function readHeroProfile(game: GameState, heroId: string) {
  const d = game.dungeon,
    b = game.battle;
  const hero = d?.heroes.find((h) => h.id === heroId);
  const catalog = d?.battleCatalog;
  if (!hero || !catalog || !d) return;
  const onBoard = b?.entities.find((e) => e.side === "hero" && e.id === heroId);
  const actor = onBoard ?? (b?.hagCauldron?.hero.id === heroId ? b.hagCauldron.hero : undefined);
  const stat = catalog.heroStats.find((c) => c.id === (actor?.heroStatId ?? hero.heroStatId));
  if (!stat?.attributesVerified || !stat.name) return;
  const light =
    b?.light ?? (d.phase === "inHamlet" || d.hamletReturn ? undefined : d.explorationSetup?.light);
  const lightBonus = lightHeroDodgeBonus(light);
  const dodge = (actor?.dodge ?? stat.dodge) + lightBonus;
  const speed = typeof stat.speed === "number" ? stat.speed : undefined;
  const effectiveSpeed =
    speed !== undefined && onBoard ? applyPackHeroSpeedModifiers(game, onBoard, speed) : speed;
  const maximumSteps =
    onBoard && !onBoard.dead && speed !== undefined ? heroMovePathLimit(game, heroId) : undefined;
  const reflexes = trapReflexModifiers(actor ?? hero);
  const printed = defences(readHeroPassiveDefence(catalog, { heroStatId: stat.id }));
  const defence = b && onBoard ? defences(readHeroPassiveDefence(b, onBoard)) : printed;
  const held = (b?.trinkets ?? d.trinkets)?.held.filter((t) => t.heroId === heroId) ?? [];
  const modifiers = held.map((t) => ({
    ...t,
    used: b?.usedTrinketIds?.includes(t.cardId) ?? false,
    speed: speedModifiers.find(([id, face]) => id === t.cardId && face === t.face)?.[2],
    dodge: dodgeModifiers(light).find(
      ([id, face, , active]) => active && id === t.cardId && face === t.face,
    )?.[2],
  }));
  const permanent =
    hero.nextQuestSkillUpgrades?.length && (d.phase !== "inHamlet" || d.finalBattleProvisions)
      ? restoreTemporarySkillUpgrades([hero])[0]!
      : hero;
  const skills = ownedHeroSkills(permanent, catalog)?.map((base) => {
    const equipped = permanent.skillIds?.includes(base.id) ?? false;
    const plan = hero.nextQuestSkillUpgrades?.find((p) => p.originalSkillId === base.id);
    const temporary = plan && catalog.skills.find((s) => s.id === plan.temporarySkillId);
    const next = catalog.skills.filter(
      (s) =>
        s.name === base.name &&
        s.level === base.level + 1 &&
        !s.verification.unverified &&
        !hero.permanentlyRemovedSkillIds?.includes(s.id) &&
        skillBelongsToFormalHero(stat.name, s),
    );
    return {
      base,
      equipped,
      temporary,
      next: next.length === 1 ? next[0] : undefined,
      current:
        temporary && (actor?.skillIds ?? hero.skillIds)?.includes(temporary.id) ? temporary : base,
    };
  });
  const nextStats = catalog.heroStats.filter(
    (s) => s.name === stat.name && s.attributesVerified && s.level === stat.level + 1,
  );
  const nextStat = nextStats.length === 1 ? nextStats[0] : undefined;
  return {
    stat,
    hero,
    xp: hero.xp ?? 0,
    skills,
    modifiers,
    nextStat,
    slots: heroSkillSlotCount(stat.level),
    trinketSlots: heroTrinketSlotCount(stat.level),
    prices: guildPrices(d),
    light,
    lightBonus,
    dodge,
    speed,
    effectiveSpeed,
    maximumSteps,
    reflexes,
    trapDodge: reflexes.reduce((n, c) => n + c.value, stat.dodge + lightBonus),
    defence,
    printed,
    areaImmunities: defence?.immunities.filter((x) => !printed?.immunities.includes(x)) ?? [],
  };
}
