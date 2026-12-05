import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import type { SkillSegment } from "../../../core/heroes/hero-skill";
import type { MonsterEffectPlan } from "../../../../../data/src/shared/monsters/monster-effects";
import { COVE_DROWNED_CREW_I_CONTENT } from "./drowned-crew-i-content";
import { COVE_DROWNED_CREW_HIGHER_CONTENT } from "./drowned-crew-higher-content";

const icon = (key: string): SkillSegment => ({ type: "icon", icon: { key, naming: "confirmed" } });
const text = (value: string): SkillSegment => ({ type: "text", text: value });

type PrintedFace =
  | (typeof COVE_DROWNED_CREW_I_CONTENT.faces)[number]
  | (typeof COVE_DROWNED_CREW_HIGHER_CONTENT.cards)[number]["faces"][number];

export function buildDrownedCrewICombatCatalog() {
  return COVE_DROWNED_CREW_I_CONTENT.faces.map(projectDrownedCrewCombatFace);
}

export function buildDrownedCrewHigherCombatCatalog() {
  return COVE_DROWNED_CREW_HIGHER_CONTENT.cards.flatMap((card) =>
    card.faces.map((face) => projectDrownedCrewCombatFace(face)),
  );
}

export function projectDrownedCrewCombatFace(
  face: PrintedFace,
): MonsterCardView & { readonly name: string; readonly level: number } {
  const typeMap = {
    large: "Large",
    small: "Small",
    unholy: "Unholy",
  } as const;
  return {
    id: face.rawId,
    name: face.name,
    level: face.level,
    life: face.life,
    speed: face.speed,
    dodge: face.dodge,
    type_position_tags: face.types.map((t) => typeMap[t as keyof typeof typeMap] ?? t),
    verification: { unverified: false },
    resistances: face.resistances.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
    immunities: face.immunities.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
    stanceGroups: face.selection.length
      ? [
          {
            stances: ["aggressive", "defensive", "ranged", "support"],
            rollTable: face.selection.map(({ min, max, slot }) => ({ min, max, skill: slot })),
          },
        ]
      : [],
    skills: face.skills.map((skill): MonsterSkillView => {
      const effects: MonsterEffectPlan["effects"] = [];
      const lines: SkillSegment[][] = [];
      let previousScope = "";
      for (const effect of skill.effects) {
        const scope = effect.kind === "heal" && effect.scope === "self" ? "self" : "target";
        let tokens: SkillSegment[];
        switch (effect.kind) {
          case "bleed":
            effects.push({
              type: "status",
              scope: "target",
              kind: "bleed",
              amount: effect.amount,
              duration: effect.duration,
            });
            tokens = [text(String(effect.amount)), icon("bleed"), text(`${effect.duration}t`)];
            break;
          case "stress":
            effects.push({ type: "stress", scope: "target", amount: effect.amount });
            tokens = [icon("stress"), text(`+${effect.amount}`)];
            break;
          case "stun":
            effects.push({
              type: "status",
              scope: "target",
              kind: "stun",
              duration: effect.duration,
            });
            tokens = [icon("stun"), text(`${effect.duration}t`)];
            break;
          case "debuff":
            effects.push({
              type: "status",
              scope: "target",
              kind: "debuff",
              duration: effect.duration,
            });
            tokens = [icon("debuff"), text(`${effect.duration}t`)];
            break;
          case "heal":
            effects.push({ type: "heal", scope: "self", amount: effect.amount });
            tokens = [icon("heal"), text(String(effect.amount))];
            break;
          case "targetPull":
            effects.push({
              type: "shuffle",
              scope: "target",
              direction: "pull",
              distance: effect.distance,
            });
            tokens = [icon("shuffle"), text(`Pull${effect.distance}`)];
            break;
          default:
            tokens = [];
        }
        if (scope === previousScope) lines.at(-1)!.push(text(","), ...tokens);
        else
          lines.push([
            icon(scope === "self" ? "self_effects" : "target_effects"),
            ...(scope === "self" ? [text("Self")] : []),
            ...tokens,
          ]);
        previousScope = scope;
      }
      const plan = {
        source: "print_front" as const,
        effects,
        signatures: lines.map((line) =>
          line
            .map((segment) => (segment.type === "text" ? segment.text : `{${segment.icon.key}}`))
            .join(""),
        ),
      };
      const targetLabel =
        skill.target === "furthest"
          ? "Furthest"
          : skill.target === "closest"
            ? "Closest"
            : skill.target;
      return {
        slot: skill.slot,
        name: skill.name,
        target: targetLabel,
        printed_labels: [
          { label: "Crit", value: skill.crit },
          { label: "Acc", value: skill.accuracy },
        ],
        unlabeled_numbers: [
          { numeric: skill.critDamage, anchor: { type: "printed_label", label: "Crit" } },
          { numeric: skill.damage, anchor: { type: "printed_label", label: "Acc" } },
          {
            numeric: skill.range,
            anchor: {
              type: "beside_icon",
              left_icon: { key: "range", naming: "confirmed" },
              inside_icon: null,
            },
          },
        ],
        lines: [
          [
            icon("damage"),
            icon("range"),
            text(String(skill.range)),
            ...Array.from({ length: skill.maxTargets }, () => icon("target_hero")),
          ],
          ...lines,
        ],
        effect_lines: lines,
        rules: { effects: plan },
      };
    }),
  };
}
