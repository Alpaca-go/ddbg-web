import type { MonsterEffectPlan } from "./monster-effects";
import type { NormalizedMonsterMediumCard, NormalizedMonsterLargeCard } from "../../shared/schema";
import {
  normalizedMonsterMediumCardSchema,
  normalizedMonsterLargeCardSchema,
} from "../../shared/schema";

/** 已核实I/II级卡面逐技能复核，R20–21。原始行保持原样，仅加可校验的原语计划。 */
const entries: readonly {
  id: string;
  name: string;
  level?: 1 | 2 | 3;
  pages: number[];
  slot: number;
  signature: string | readonly string[];
  effects: MonsterEffectPlan["effects"];
}[] = [
  {
    id: "monster_medium:p106",
    name: "Perfect Reflection",
    level: 3,
    pages: [106, 107, 108],
    slot: 1,
    signature: ["{target_effects}{damage}+3vs{mark},2{bleed}3t,", "{stress}+1"],
    effects: [
      { type: "damageBonus", condition: "marked", amount: 3 },
      { type: "status", scope: "target", kind: "bleed", amount: 2, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    id: "monster_medium:p106",
    name: "Perfect Reflection",
    level: 3,
    pages: [106, 107, 108],
    slot: 2,
    signature: "{target_effects}{stress}+2",
    effects: [{ type: "stress", scope: "target", amount: 2 }],
  },
  // K-002：Imperfect Reflection We Are the Same · FRONT p109–111。
  {
    id: "monster_medium:p109",
    name: "Imperfect Reflection",
    level: 3,
    pages: [109, 110, 111],
    slot: 2,
    signature: "{target_effects}{stress}+1",
    effects: [{ type: "stress", scope: "target", amount: 1 }],
  },
  // K-002：Imperfect Reflection It Chooses · FRONT p109（R-001 / R-048）。
  {
    id: "monster_medium:p109",
    name: "Imperfect Reflection",
    level: 3,
    pages: [109, 110, 111],
    slot: 1,
    signature: "{target_effects}{mark}2t,{stun}1t",
    effects: [
      { type: "status", scope: "target", kind: "mark", duration: 2 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
    ],
  },
  // A-01：`monster_large:p018` slot 1 Refashion Them · FRONT p018（R-001 / R-048）。
  {
    id: "monster_large:p018",
    name: "Ancestor 2",
    level: 3,
    pages: [18],
    slot: 1,
    signature: "{target_effects}3{bleed}3t,{stress}+1,{light}-1",
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
      { type: "light", scope: "target", amount: -1 },
    ],
  },
  // A-01：`monster_large:p018` slot 2 Unmake Them All · FRONT p018（R-001 / R-048）。
  {
    id: "monster_large:p018",
    name: "Ancestor 2",
    level: 3,
    pages: [18],
    slot: 2,
    signature: "{target_effects}2{bleed}4t,{stress}+1",
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 2, duration: 4 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  // A-01：`monster_large:p018` slot 3 Embrace Futility · FRONT p018（R-001 / R-048）。
  {
    id: "monster_large:p018",
    name: "Ancestor 2",
    level: 3,
    pages: [18],
    slot: 3,
    signature: "{target_effects}{debuff}2t,{stress}+2,{shuffle}Push2",
    effects: [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "stress", scope: "target", amount: 2 },
      { type: "shuffle", scope: "target", direction: "push", distance: 2 },
    ],
  },
  // A-01：`monster_large:p020` slot 1 Know This · FRONT p020（R-001 / R-048）。
  {
    id: "monster_large:p020",
    name: "Heart of Darkness",
    level: 3,
    pages: [20],
    slot: 1,
    signature: "{target_effects}{stress}+3,{light}-1",
    effects: [
      { type: "stress", scope: "target", amount: 3 },
      { type: "light", scope: "target", amount: -1 },
    ],
  },
  // A-01：`monster_large:p020` slot 2 Puncture · FRONT p020（R-001 / R-048）。
  {
    id: "monster_large:p020",
    name: "Heart of Darkness",
    level: 3,
    pages: [20],
    slot: 2,
    signature: "{target_effects}3{bleed}3t,{stress}+1",
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  // A-01：`monster_large:p020` slot 3 Dissolution · FRONT p020（R-001 / R-048）。
  {
    id: "monster_large:p020",
    name: "Heart of Darkness",
    level: 3,
    pages: [20],
    slot: 3,
    signature: "{target_effects}{stun}1t,3{blight}3t,{stress}+1",
    effects: [
      { type: "status", scope: "target", kind: "stun", duration: 1 },
      { type: "status", scope: "target", kind: "blight", amount: 3, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    id: "monster_medium:ADD_014:p001",
    name: "Perfect Reflection",
    level: 3,
    pages: [1, 2],
    slot: 1,
    signature: ["{target_effects}{damage}+3vs{mark},2{bleed}3t,", "{stress}+1"],
    effects: [
      { type: "damageBonus", condition: "marked", amount: 3 },
      { type: "status", scope: "target", kind: "bleed", amount: 2, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    id: "monster_medium:ADD_014:p001",
    name: "Perfect Reflection",
    level: 3,
    pages: [1, 2],
    slot: 2,
    signature: "{target_effects}{stress}+2",
    effects: [{ type: "stress", scope: "target", amount: 2 }],
  },
  {
    id: "monster_medium:ADD_014:p003",
    name: "Imperfect Reflection",
    level: 3,
    pages: [3, 4],
    slot: 1,
    signature: "{target_effects}{mark}2t,{stun}1t",
    effects: [
      { type: "status", scope: "target", kind: "mark", duration: 2 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
    ],
  },
  {
    id: "monster_medium:ADD_014:p003",
    name: "Imperfect Reflection",
    level: 3,
    pages: [3, 4],
    slot: 2,
    signature: "{target_effects}{stress}+1",
    effects: [{ type: "stress", scope: "target", amount: 1 }],
  },
];

export function attachVerifiedMonsterEffects(
  cards: readonly NormalizedMonsterMediumCard[],
): NormalizedMonsterMediumCard[];
export function attachVerifiedMonsterEffects(
  cards: readonly NormalizedMonsterLargeCard[],
  large: true,
): NormalizedMonsterLargeCard[];
export function attachVerifiedMonsterEffects(
  cards: readonly NormalizedMonsterMediumCard[],
  large = false,
) {
  const applicable = entries.filter((e) =>
    e.id.startsWith(large ? "monster_large:" : "monster_medium:"),
  );
  for (const entry of applicable) {
    const card = cards.find((c) => c.id === entry.id);
    if (
      !card ||
      cards.filter((c) => c.id === entry.id).length !== 1 ||
      !("skills" in card) ||
      card.name !== entry.name ||
      card.level !== (entry.level ?? 1) ||
      JSON.stringify(card.pages) !== JSON.stringify(entry.pages)
    )
      throw new Error(`怪物效果身份不符：${entry.id}`);
    const skill = card.skills.find((s) => s.slot === entry.slot);
    if (
      !skill ||
      card.skills.filter((s) => s.slot === entry.slot).length !== 1 ||
      skill.effect_lines.length !==
        (typeof entry.signature === "string" ? 1 : entry.signature.length) ||
      skill.effect_lines
        .flat()
        .some(
          (s) => s.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(s.icon.naming),
        )
    )
      throw new Error(`怪物效果行未核实：${entry.id}/${entry.slot}`);
    const signatures = skill.effect_lines.map((line) =>
      line
        .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
        .join("")
        .replace(/\s+/g, ""),
    );
    const expected = typeof entry.signature === "string" ? [entry.signature] : entry.signature;
    if (JSON.stringify(signatures) !== JSON.stringify(expected))
      throw new Error(`怪物效果行漂移：${entry.id}/${entry.slot}`);
  }
  return cards.map((card) => {
    if (!("skills" in card)) return card;
    const next = {
      ...card,
      skills: card.skills.map((skill) => {
        const entry = applicable.find((e) => e.id === card.id && e.slot === skill.slot);
        return entry
          ? {
              ...skill,
              rules: {
                ...skill.rules,
                effects: {
                  source: "print_front" as const,
                  signatures:
                    typeof entry.signature === "string" ? [entry.signature] : [...entry.signature],
                  effects: entry.effects,
                },
              },
            }
          : skill;
      }),
    };
    return large
      ? normalizedMonsterLargeCardSchema.parse(next)
      : normalizedMonsterMediumCardSchema.parse(next);
  });
}
