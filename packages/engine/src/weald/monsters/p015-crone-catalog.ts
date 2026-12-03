import {
  CRONE_ATTACKS,
  readWealdCroneProfile,
} from "../../../../data/src/weald/monsters/p015-crone";
import type { DungeonBattleCatalog } from "../../shared/dungeon/dungeon";
import type { MonsterSkillView } from "../../shared/core/monster-skill";
import type { SkillSegment } from "../../core/heroes/hero-skill";
import { wealdMonsterEffectLines } from "../../../../data/src/weald/monsters/monster-effect-line";

export const CRONE_CARD_ID = "monster_medium:weald:p015";
const icon = (key: string): SkillSegment => ({ type: "icon", icon: { key, naming: "confirmed" } });
const text = (text: string): SkillSegment => ({ type: "text", text });

/** R-253：任务例外独立目录，不扩充随机怪物池。 */
export function buildWealdCroneCatalog(): DungeonBattleCatalog["monsters"][number] {
  const card = readWealdCroneProfile();
  const skills = CRONE_ATTACKS.map((rule): MonsterSkillView => {
    const { slot, name, target, range, targets, damageRoll, effects } = rule;
    const signatures = wealdMonsterEffectLines(rule);
    const effect_lines = signatures.map((signature) =>
      signature
        .split(/(\{[a-z_]+\})/)
        .filter(Boolean)
        .map((part) => (part.startsWith("{") ? icon(part.slice(1, -1)) : text(part))),
    );
    const stats = [
      ...(damageRoll ? [icon("damage")] : []),
      icon("range"),
      text(String(range)),
      ...Array.from({ length: targets }, () => icon("target_hero")),
    ];
    const plan = {
      source: "print_front" as const,
      signatures,
      effects,
    };
    return {
      slot,
      name,
      target,
      printed_labels: damageRoll
        ? [
            { label: "Crit", value: damageRoll.crit },
            { label: "Acc", value: damageRoll.acc },
          ]
        : [],
      unlabeled_numbers: [
        ...(damageRoll
          ? [
              {
                text: String(damageRoll.criticalDamage),
                numeric: damageRoll.criticalDamage,
                anchor: { type: "printed_label" as const, label: "Crit" },
              },
              {
                text: String(damageRoll.damage),
                numeric: damageRoll.damage,
                anchor: { type: "printed_label" as const, label: "Acc" },
              },
            ]
          : []),
        {
          text: String(range),
          numeric: range,
          anchor: {
            type: "beside_icon",
            left_icon: { key: "range", naming: "confirmed" },
            inside_icon: null,
          },
        },
      ],
      lines: [stats, ...effect_lines],
      effect_lines,
      rules: { effects: plan },
    };
  });
  return {
    ...card,
    verification: { unverified: false },
    resistances: card.resistances.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
    skills,
  };
}
