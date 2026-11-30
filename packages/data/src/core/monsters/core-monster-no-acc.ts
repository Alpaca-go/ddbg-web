import { z } from "zod";
import type { MonsterEffectPlan } from "./monster-effects";
import { monsterEffectLines } from "../../shared/monsters/monster-effect-line";

const range = z.int().nonnegative();
export const coreMonsterNoAccSchema = z.discriminatedUnion("side", [
  z.strictObject({
    side: z.literal("hero"),
    target: z.literal("Crowded"),
    range,
    targets: z.int().min(1).max(4),
  }),
  z.strictObject({ side: z.literal("self"), target: z.literal("Self") }),
  z.strictObject({
    side: z.literal("ally"),
    target: z.literal("Most Wounded"),
    range,
    buffDuration: z.int().positive(),
    heal: z.literal("all"),
  }),
]);

export type CoreMonsterNoAcc = z.infer<typeof coreMonsterNoAccSchema>;
export type CoreMonsterAllySkill = Extract<CoreMonsterNoAcc, { side: "ally" }>;

type ApprovedNoAccSkill = {
  id: string;
  name: string;
  level: 2 | 3;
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
  WICKED_SURGE,
  BONE_BEARER_RALLY,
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
  if (rule.side === "ally") return `{target_effects}{buff}${rule.buffDuration}t,{heal}All{heal}`;
  const ordinary = effects?.filter((effect) => effect.type !== "cleanse") ?? [];
  const lines = monsterEffectLines(ordinary, `${entry.id} / ${entry.slot}`).join("");
  const cleanse = effects?.find((effect) => effect.type === "cleanse");
  if (!cleanse) return lines;
  // 旧目录保留印刷的合并治疗标记与 Remove 栏的图样别名、顺序。
  const icons = [...cleanse.kinds]
    .sort((a, b) => b.localeCompare(a))
    .map((kind) => (kind === "blight" ? "{blight_resist}" : `{${kind}}`))
    .join("");
  return lines.replace("{heal}", "{damage_or_heal_combined_marker}{heal}") + `,Remove:${icons}`;
}
