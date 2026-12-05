import { COVE_ATTACK_SIGNATURES } from "./monster-attack-print.build";
import { COVE_MONSTER_ATTACK_RULES } from "./monster-rulings";
import { matchesCoveAttackPrint, matchesCoveDefencePrint } from "./monster-print.build";
import { COVE_MONSTER_PROFILES } from "./monster-profiles";
import type { NormalizedMonsterLargeCard, NormalizedMonsterMediumCard } from "../../shared/schema";

function shuffleEffects(entry: (typeof COVE_MONSTER_ATTACK_RULES)[number]) {
  if (!entry.shuffle) return undefined;
  return [
    {
      type: "shuffle" as const,
      scope: entry.shuffle.scope,
      direction: entry.shuffle.direction,
      distance: entry.shuffle.distance,
    },
  ];
}

/** R-COVE-230、R-COVE-232：附加印刷核准语义；图标命名仍按 Q-186 停点。 */
export function attachVerifiedCoveMonster<
  T extends NormalizedMonsterMediumCard | NormalizedMonsterLargeCard,
>(card: T): T {
  if ("card_kind" in card && card.card_kind === "large_monster_reference") return card;
  if (!("skills" in card)) return card;
  const profile = COVE_MONSTER_PROFILES.find((entry) => entry.cardId === card.id);
  const attacks = COVE_MONSTER_ATTACK_RULES.filter((entry) => entry.cardId === card.id);
  if (
    !profile ||
    card.name !== profile.name ||
    card.level !== profile.level ||
    card.life !== profile.life ||
    JSON.stringify(card.pages) !== JSON.stringify(profile.pages) ||
    !matchesCoveDefencePrint(card, profile) ||
    card.skills.length !== attacks.length
  )
    throw new Error(`Cove R-COVE-230 卡身份不符：${card.id}`);
  return {
    ...card,
    rules: {
      ...card.rules,
      coveProfile: profile,
      resistances: [...profile.resistances],
      immunities: [...profile.immunities],
      ...(profile.shuffleResist ? { shuffleResist: profile.shuffleResist } : {}),
      ...(profile.shuffleImmune ? { shuffleImmune: profile.shuffleImmune } : {}),
    },
    dodge: profile.dodge,
    speed: profile.speed,
    stanceGroups: profile.stanceGroups,
    ...(profile.innateProtection === undefined
      ? {}
      : { innateProtection: profile.innateProtection }),
    skills: card.skills.map((skill) => {
      const rule = attacks.find((entry) => entry.slot === skill.slot);
      const signature = COVE_ATTACK_SIGNATURES[`${card.id}:${skill.slot}`]?.map((line) =>
        line.replace("{amount}", String(rule?.afterAttackSelfWounds ?? "")),
      );
      const shuffle = rule ? shuffleEffects(rule) : undefined;
      const entry = rule && {
        ...rule,
        ...(signature ? { effectSignatures: [...signature] } : {}),
        ...(shuffle ? { effects: [...(rule.effects ?? []), ...shuffle] } : {}),
      };
      if (!entry || !matchesCoveAttackPrint(skill, entry))
        throw new Error(`Cove R-COVE-230 技能卡面漂移：${card.id} / ${skill.slot}`);
      return {
        ...skill,
        target: entry.target,
        rules: { ...skill.rules, coveAttack: entry },
      };
    }),
  };
}
