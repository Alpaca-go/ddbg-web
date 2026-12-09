import type { RawCard } from "../../shared/card-normalization";
import type { NormalizedMonsterLargeCard, NormalizedMonsterMediumCard } from "../../shared/schema";
import { warrensMonsterProfileSchema, WARRENS_MONSTER_ATTACK_RULES } from "./monster-rules";
import { WARRENS_MONSTER_PROFILES } from "./monster-profiles";

/** 附加 Kyries 审阅稿核准的语义；原始图标命名状态保持不变。 */
export function attachVerifiedWarrensMonsters(
  cards: readonly NormalizedMonsterMediumCard[],
  rawCards: readonly RawCard[],
): NormalizedMonsterMediumCard[] {
  const fronts = new Map(rawCards.map((card) => [card.id, card.faces.front]));
  return cards.map((card) => {
    if (!("skills" in card)) return card;
    const front = fronts.get(card.id);
    const profile = WARRENS_MONSTER_PROFILES.find((entry) => entry.cardId === card.id);
    const attacks = WARRENS_MONSTER_ATTACK_RULES.filter((entry) => entry.cardId === card.id);
    if (
      !front ||
      !profile ||
      card.name !== profile.name ||
      card.level !== profile.level ||
      card.life !== profile.life ||
      JSON.stringify(card.pages) !== JSON.stringify(profile.pages) ||
      card.skills.length !== attacks.length
    )
      throw new Error(`Warrens 卡身份不符：${card.id}`);
    return {
      ...card,
      dodge: profile.dodge,
      speed: profile.speed,
      stanceGroups: profile.stanceGroups,
      rules: {
        ...card.rules,
        warrensProfile: warrensMonsterProfileSchema.parse(profile),
        resistances: [...profile.resistances],
        immunities: [...profile.immunities],
        shuffleResist: profile.shuffleResist,
        shuffleImmune: profile.shuffleImmune,
      },
      skills: card.skills.map((skill) => {
        const rule = attacks.find((entry) => entry.slot === skill.slot);
        if (!rule) throw new Error(`Warrens 未核准技能：${card.id} / ${skill.slot}`);
        return {
          ...skill,
          target: rule.target,
          rules: { ...skill.rules, warrensAttack: rule },
        };
      }),
    };
  });
}

export function attachVerifiedWarrensLargeMonsters(
  cards: readonly NormalizedMonsterLargeCard[],
  rawCards: readonly RawCard[],
): NormalizedMonsterLargeCard[] {
  return attachVerifiedWarrensMonsters(
    cards as NormalizedMonsterMediumCard[],
    rawCards,
  ) as NormalizedMonsterLargeCard[];
}
