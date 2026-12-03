import type { MonsterEffectPlan } from "../../shared/monsters/monster-effects";
import { z } from "zod";
import file from "../../../normalized/extension/weald/quest_exception_monsters.json";
import { monsterStanceGroupsSchema } from "../../shared/monster-stance";
import type { WealdMonsterDamageRoll } from "./monster-rules";

export const CRONE_CARD_ID = "monster_medium:weald:p015";
/** 核准任务例外，不授予随机池资格。 */
export function readWealdCroneProfile() {
  return z
    .object({
      id: z.literal(CRONE_CARD_ID),
      name: z.literal("Crone"),
      level: z.literal(2),
      life: z.literal(12),
      speed: z.literal(3),
      dodge: z.literal(3),
      resistances: z.tuple([z.literal("blight"), z.literal("debuff")]),
      immunities: z.array(z.never()).length(0),
      type_position_tags: z.tuple([z.literal("Human"), z.literal("Back")]),
      stanceGroups: monsterStanceGroupsSchema,
      combatReady: z.literal(true),
      deploymentOnly: z.literal(false),
    })
    .parse(file.cards[0]);
}

type CroneAttack = {
  cardId: typeof CRONE_CARD_ID;
  slot: 1 | 2 | 3;
  name: string;
  target: "Crowded" | "Closest";
  range: number;
  targets: number;
  damageRoll: WealdMonsterDamageRoll | null;
  effects: MonsterEffectPlan["effects"];
};

/** 光照以 self scope 每次行动结算一次；纯效果技能无 Acc 和伤害。 */
export const CRONE_ATTACKS: readonly CroneAttack[] = [
  {
    cardId: CRONE_CARD_ID,
    slot: 1,
    name: "Curse of Vulnerability",
    target: "Crowded",
    range: 2,
    targets: 2,
    damageRoll: { crit: 1, criticalDamage: 4, acc: 9, damage: 2 },
    effects: [
      { type: "status", scope: "target", kind: "mark", duration: 2 },
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
    ],
  },
  {
    cardId: CRONE_CARD_ID,
    slot: 2,
    name: "Fetid Censer",
    target: "Closest",
    range: 0,
    targets: 1,
    damageRoll: { crit: 1, criticalDamage: 6, acc: 9, damage: 3 },
    effects: [
      { type: "status", scope: "target", kind: "blight", amount: 3, duration: 2 },
      { type: "stress", scope: "target", amount: 1 },
      { type: "disease", scope: "target" },
    ],
  },
  {
    cardId: CRONE_CARD_ID,
    slot: 3,
    name: "Embrace the Dark",
    target: "Crowded",
    range: 2,
    targets: 2,
    damageRoll: null,
    effects: [
      { type: "stress", scope: "target", amount: 1 },
      { type: "light", scope: "self", amount: -1 },
    ],
  },
];
