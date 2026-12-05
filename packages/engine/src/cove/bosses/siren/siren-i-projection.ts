import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import type { SkillSegment } from "../../../core/heroes/hero-skill";
import type { MonsterEffectPlan } from "../../../../../data/src/shared/monsters/monster-effects";
import { COVE_SIREN_I_CONTENT } from "./siren-i-content";

const icon = (key: string): SkillSegment => ({ type: "icon", icon: { key, naming: "confirmed" } });
const text = (value: string): SkillSegment => ({ type: "text", text: value });

type PrintedFace = (typeof COVE_SIREN_I_CONTENT.faces)[number];

export function buildSirenICombatCatalog(): MonsterCardView[] {
  return COVE_SIREN_I_CONTENT.faces.map((face): MonsterCardView => projectSirenCombatFace(face));
}

export function projectSirenCombatFace(face: PrintedFace): MonsterCardView {
  const typeMap = {
    eldritch: "Eldritch",
    large: "Large",
    unholy: "Unholy",
    beast: "Beast",
  } as const;
  return {
    id: face.rawId,
    life: face.life,
    speed: face.speed,
    ...(face.dodge === undefined ? {} : { dodge: face.dodge }),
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
        const scope =
          effect.kind === "selfPull" ||
          effect.kind === "selfPush" ||
          (effect.kind === "buff" && effect.scope === "self") ||
          (effect.kind === "heal" && effect.scope === "self")
            ? "self"
            : "target";
        let tokens: SkillSegment[];
        switch (effect.kind) {
          case "selfPull":
          case "selfPush": {
            const direction = effect.kind === "selfPull" ? "pull" : "push";
            effects.push({
              type: "shuffle",
              scope: "self",
              direction,
              distance: effect.distance,
            });
            tokens = [
              icon("shuffle"),
              text(`${direction === "pull" ? "Pull" : "Push"}${effect.distance}`),
            ];
            break;
          }
          case "bleed":
          case "blight":
            effects.push({
              type: "status",
              scope: "target",
              kind: effect.kind,
              amount: effect.amount,
              duration: effect.duration,
            });
            tokens = [text(String(effect.amount)), icon(effect.kind), text(`${effect.duration}t`)];
            break;
          case "stress":
            effects.push({ type: "stress", scope: "target", amount: effect.amount });
            tokens = [icon("stress"), text(`+${effect.amount}`)];
            break;
          case "stun":
          case "debuff":
            effects.push({
              type: "status",
              scope: "target",
              kind: effect.kind,
              duration: effect.duration,
            });
            tokens = [icon(effect.kind), text(`${effect.duration}t`)];
            break;
          case "disease":
            effects.push({ type: "disease", scope: "target" });
            tokens = [icon("disease")];
            break;
          case "buff":
            effects.push({
              type: "status",
              scope: "self",
              kind: "buff",
              duration: effect.duration,
            });
            tokens = [icon("buff"), text(`${effect.duration}t`)];
            break;
          case "heal":
            effects.push({ type: "heal", scope: effect.scope, amount: effect.amount });
            tokens = [icon("heal"), text(String(effect.amount))];
            break;
          case "summon":
            tokens = [icon("summon")];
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
        skill.target === "crowded"
          ? "Crowded"
          : skill.target === "mostStressed"
            ? "Most Stressed"
            : skill.target === "mostWoundedMonster"
              ? "Most Wounded Monster"
              : skill.target === "furthest"
                ? "Furthest"
                : skill.target === "closest"
                  ? "Closest"
                  : skill.target === "self"
                    ? "Self"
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
        ...(lines.length ? { rules: { effects: plan } } : {}),
      };
    }),
  };
}
