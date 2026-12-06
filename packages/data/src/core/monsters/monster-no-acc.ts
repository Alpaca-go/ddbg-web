import { GESTATING_HEART_DISPERSION } from "../bosses/final/gestating-heart";
import { COLLECTED_VESTAL_SKILLS } from "../bosses/collector/collector";
import { TIME_HEALS_ALL } from "../bosses/ancestor/ancestor";
import {
  MAMMOTH_CYST,
  MAMMOTH_CYST_NO_ACC,
  RECONSTITUTE_SLOT,
  REVIVIFY_SLOT,
  WHITE_CELL_STALK,
} from "../bosses/mammoth-cyst/mammoth-cyst";
import { z } from "zod";
import type { MonsterEffectPlan } from "../../shared/monsters/monster-effects";
import { monsterEffectLines } from "../../shared/monsters/monster-effect-line";

const range = z.int().nonnegative();
export const coreMonsterNoAccSchema = z.union([
  z.strictObject({
    side: z.literal("hero"),
    target: z.literal("Crowded"),
    range,
    targets: z.int().min(1).max(4),
  }),
  z.strictObject({
    side: z.literal("summon"),
    target: z.null(),
    pool: z.literal("darkestDungeon"),
  }),
  z.strictObject({ side: z.literal("self"), target: z.literal("Self") }),
  z.strictObject({
    side: z.literal("ally"),
    target: z.literal("Most Wounded"),
    range,
    buffDuration: z.int().positive(),
    heal: z.literal("all"),
  }),
  z.strictObject({
    side: z.literal("ally"),
    target: z.enum(["Closest", "Most Wounded", MAMMOTH_CYST.name]),
    range,
  }),
]);

export type CoreMonsterNoAcc = z.infer<typeof coreMonsterNoAccSchema>;
export type CoreMonsterAllySkill = Extract<CoreMonsterNoAcc, { side: "ally"; heal: "all" }>;

export type ApprovedNoAccSkill = {
  id: string;
  name: string;
  level: 1 | 2 | 3;
  slot: number;
  skill: string;
  rule: CoreMonsterNoAcc;
  effects?: MonsterEffectPlan["effects"];
};

export const BONE_BEARER_RALLY = {
  id: "monster_medium:p016",
  name: "Bone Bearer",
  level: 3,
  slot: 3,
  skill: "Unholy Rally",
  rule: { side: "ally", target: "Most Wounded", range: 2, buffDuration: 2, heal: "all" },
} satisfies ApprovedNoAccSkill;

export const WICKED_SURGE = {
  id: "monster_medium:p016",
  name: "Bone Bearer",
  level: 3,
  slot: 1,
  skill: "Wicked Surge",
  rule: { side: "hero", target: "Crowded", range: 2, targets: 3 },
  effects: [
    { type: "status", scope: "target", kind: "debuff", duration: 2 },
    { type: "stress", scope: "target", amount: 1 },
  ],
} satisfies ApprovedNoAccSkill;

export const CORE_MONSTER_NO_ACC: readonly ApprovedNoAccSkill[] = [
  ...COLLECTED_VESTAL_SKILLS,
  ...MAMMOTH_CYST_NO_ACC,
  TIME_HEALS_ALL,
  GESTATING_HEART_DISPERSION,
  WICKED_SURGE,
  BONE_BEARER_RALLY,
  {
    id: "monster_medium:p069",
    name: "Rapturous Cultist",
    level: 3,
    slot: 1,
    skill: "Flesh Wall",
    rule: { side: "self", target: "Self" },
    effects: [{ type: "status", scope: "self", kind: "guard", duration: 1 }],
  },
  {
    id: "monster_medium:p069",
    name: "Rapturous Cultist",
    level: 3,
    slot: 2,
    skill: "Flesh to Flesh",
    rule: { side: "ally", target: "Most Wounded", range: 0 },
    effects: [{ type: "heal", scope: "target", amount: 9 }],
  },
  {
    id: "monster_medium:p086",
    name: "Defensive Growth",
    level: 3,
    slot: 1,
    skill: "Bolster",
    rule: { side: "ally", target: "Closest", range: 1 },
    effects: [{ type: "status", scope: "target", kind: "buff", duration: 3 }],
  },
  {
    id: "monster_medium:p086",
    name: "Defensive Growth",
    level: 3,
    slot: 2,
    skill: "Ritualic Restoration",
    rule: { side: "ally", target: "Closest", range: 1 },
    effects: [
      { type: "shuffle", scope: "self", direction: "push", distance: 2 },
      { type: "heal", scope: "target", amount: 17 },
    ],
  },
  {
    id: "monster_medium:p053",
    name: "Rattler",
    level: 2,
    slot: 1,
    skill: "Warning Rattle",
    rule: { side: "self", target: "Self" },
    effects: [
      { type: "status", scope: "self", kind: "buff", duration: 2 },
      { type: "status", scope: "self", kind: "guard", duration: 1 },
      { type: "status", scope: "self", kind: "riposte", duration: 1 },
    ],
  },
  {
    id: "monster_large:p004",
    name: "Adder",
    level: 3,
    slot: 3,
    skill: "Molt",
    rule: { side: "self", target: "Self" },
    effects: [
      { type: "status", scope: "self", kind: "buff", duration: 2 },
      { type: "heal", scope: "self", amount: 9 },
      { type: "cleanse", scope: "self", kinds: ["bleed", "blight"] },
    ],
  },
];

export function coreMonsterNoAccPrint(entry: ApprovedNoAccSkill): string {
  const { rule, effects } = entry;
  if (rule.side === "summon") return "{target_effects}{summon}";
  if ("heal" in rule) return `{target_effects}{buff}${rule.buffDuration}t,{heal}All{heal}`;
  const ordinary = effects?.filter((effect) => effect.type !== "cleanse") ?? [];
  const lines = monsterEffectLines(ordinary, `${entry.id} / ${entry.slot}`).join("");
  if (entry.id === MAMMOTH_CYST.id && entry.slot === REVIVIFY_SLOT)
    return lines.replace("{heal}", "{damage_or_heal_combined_marker}") + "{heal}";
  if (entry.id === WHITE_CELL_STALK.id && entry.slot === RECONSTITUTE_SLOT)
    return lines.replace(",{buff}", "{heal},{buff}");
  if (entry.id === "monster_medium:p069" && entry.slot === 2)
    return lines.replace("{heal}", "{damage_or_heal_combined_marker}{heal}");
  if (entry.id === "monster_medium:p086" && entry.slot === 2) return lines + "{heal}";
  const cleanse = effects?.find((effect) => effect.type === "cleanse");
  if (!cleanse) return lines;
  // 旧目录保留印刷的合并治疗标记与 Remove 栏的图样别名、顺序。
  const icons = [...cleanse.kinds]
    .sort((a, b) => b.localeCompare(a))
    .map((kind) => (kind === "blight" ? "{blight_resist}" : `{${kind}}`))
    .join("");
  return lines.replace("{heal}", "{damage_or_heal_combined_marker}{heal}") + `,Remove:${icons}`;
}
