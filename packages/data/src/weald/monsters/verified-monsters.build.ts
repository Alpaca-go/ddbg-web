import { WEALD_MONSTER_ATTACK_RULES, wealdMonsterProfileSchema } from "./monster-rulings";
import { verifyWealdAttackPrint, verifyWealdDefencePrint } from "./monster-print.build";
import { WEALD_MONSTER_PROFILES } from "./monster-profiles";
import type { RawCard } from "../../shared/card-normalization";
import type { NormalizedMonsterMediumCard } from "../../shared/schema";

/** R-230、R-232：附加核准语义；原始图标命名状态保持原状。 */
export function attachVerifiedWealdMonsters(
  cards: readonly NormalizedMonsterMediumCard[],
  rawCards: readonly RawCard[],
): NormalizedMonsterMediumCard[] {
  const fronts = new Map(rawCards.map((card) => [card.id, card.faces.front]));
  return cards.map((card) => {
    if (!("skills" in card)) return card;
    const front = fronts.get(card.id);
    const profile = WEALD_MONSTER_PROFILES.find((entry) => entry.cardId === card.id);
    const attacks = WEALD_MONSTER_ATTACK_RULES.filter((entry) => entry.cardId === card.id);
    if (
      !front ||
      !profile ||
      card.name !== profile.name ||
      card.level !== 1 ||
      card.life !== profile.life ||
      JSON.stringify(card.pages) !== JSON.stringify(profile.pages) ||
      card.skills.length !== attacks.length ||
      new Set(card.skills.map((skill) => skill.slot)).size !== attacks.length
    )
      throw new Error(`Weald R-230 卡身份不符：${card.id}`);
    const resistanceIcon = verifyWealdDefencePrint(card, front, profile.resistance);
    const frontIcons = new Set(
      front.icons.filter((icon) => !icon.decor).map((icon) => icon.iconId),
    );
    return {
      ...card,
      rules: {
        ...card.rules,
        wealdProfile: wealdMonsterProfileSchema.parse({ ...profile, resistanceIcon }),
      },
      dodge: profile.dodge,
      speed: profile.speed,
      stanceGroups: profile.stanceGroups,
      skills: card.skills.map((skill) => {
        const rule = attacks.find((entry) => entry.slot === skill.slot);
        if (!rule) throw new Error(`Weald R-230 未核准技能：${card.id} / ${skill.slot}`);
        const effectSignatures = verifyWealdAttackPrint(skill, rule, frontIcons);
        return {
          ...skill,
          target: rule.target,
          rules: { ...skill.rules, wealdAttack: { ...rule, effectSignatures } },
        };
      }),
    };
  });
}
