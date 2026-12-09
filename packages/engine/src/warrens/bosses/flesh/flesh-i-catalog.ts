import {
  FLESH_I_ATTACKS,
  fleshIContent,
} from "../../../../../data/src/warrens/bosses/flesh/flesh-attacks";
import type { HeroSkillCardView, SkillSegment } from "../../../core/heroes/hero-skill";
import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import { readWarrensMonsterAttack } from "../../monsters/monster-attack";

function icon(key: string): SkillSegment {
  return { type: "icon", icon: { key, naming: "confirmed" } };
}

/** 中型怪物正面 p29。 */
const heart = fleshIContent.faces.find((face) => face.role === "heart")!;
export const fleshHeartHeal = heart.skills.find((skill) => skill.rollKind === "heal")!;

export const fleshHeartHealView: HeroSkillCardView = {
  id: `${heart.rawId}:skill${fleshHeartHeal.slot}`,
  hero: null,
  verification: { unverified: false },
  printed_labels: [
    { label: "Crit", value: fleshHeartHeal.crit },
    { label: "Acc", value: fleshHeartHeal.accuracy },
  ],
  unlabeled_numbers: [
    { numeric: fleshHeartHeal.critHeal, anchor: { type: "printed_label", label: "Crit" } },
    { numeric: fleshHeartHeal.heal, anchor: { type: "printed_label", label: "Acc" } },
    {
      numeric: null,
      text: `${fleshHeartHeal.rangeMin}-${fleshHeartHeal.rangeMax}`,
      anchor: {
        type: "beside_icon",
        left_icon: { key: "range", naming: "confirmed" },
        inside_icon: null,
      },
    },
  ],
  stats_line: [icon("heal"), icon("range"), icon("target_monster")],
  effect_lines: [],
  rules: {
    range: { source: "print_front", min: fleshHeartHeal.rangeMin, max: fleshHeartHeal.rangeMax },
  },
};

export function buildFleshICombatCatalog(): readonly MonsterCardView[] {
  return fleshIContent.faces.map((face) => {
    const printed = face.skills[0]!;
    const card: MonsterCardView & { readonly name: string } = {
      id: face.rawId,
      name: face.name,
      life: fleshIContent.oneBodySharedLife,
      dodge: face.dodge,
      speed: face.speed,
      verification: { unverified: false },
      type_position_tags: ["Eldritch"],
      resistances: face.resistances.map((key) => ({ key, naming: "confirmed" })),
      immunities: face.immunities.map((kind) => ({ key: `${kind}_resist`, naming: "confirmed" })),
      stanceGroups: [{ stances: printed.requiredStances, skill: printed.slot }],
      skills: [],
    };
    const rule = FLESH_I_ATTACKS.find((attack) => attack.cardId === card.id);
    const skill: MonsterSkillView = {
      slot: printed.slot,
      name: printed.name,
      target: rule?.target ?? "Closest",
      printed_labels: [],
      unlabeled_numbers: [],
      effect_lines: [],
      lines: [],
      ...(rule ? { rules: { warrensAttack: rule } } : {}),
    };
    const attack = rule && readWarrensMonsterAttack(card, skill);
    if (attack?.status === "refused") throw new Error(`${card.id}：${attack.reason}`);
    const view = attack?.view ?? fleshHeartHealView;
    return {
      ...card,
      skills: [
        {
          ...skill,
          printed_labels: view.printed_labels,
          unlabeled_numbers: view.unlabeled_numbers,
          effect_lines: view.effect_lines,
          lines: [...(view.stats_line ? [view.stats_line] : []), ...view.effect_lines],
        },
      ],
    };
  });
}
