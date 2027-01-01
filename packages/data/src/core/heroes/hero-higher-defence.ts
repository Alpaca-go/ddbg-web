import { z } from "zod";
import { sameJsonValue } from "../../shared/stable-json";

const condition = z.enum(["stun", "bleed", "blight", "debuff", "shuffle", "disease"]);
export const higherHeroDefenceSchema = z.strictObject({
  resistances: z.array(condition).max(3),
  immunities: z.array(condition).max(2),
  source: z.enum(["print_front", "print_back"]),
});
export type HigherHeroDefence = z.infer<typeof higherHeroDefenceSchema>;
type DefenceKind = z.infer<typeof condition>;
// 全局语义待审的图样按本卡面的已核准位置解释。
type DefencePrint = DefenceKind | readonly [iconPosition: number, kind: DefenceKind];
/** 分批限定卡与左右栏；不改全局词典。 */
export const higherHeroDefenceApprovals: readonly {
  id: string;
  name: string;
  level: number;
  resistances: readonly DefencePrint[];
  immunities: readonly DefencePrint[];
}[] = [
  {
    id: "hero_stat:core:h01:p001:back",
    name: "CRUSADER",
    level: 2,
    resistances: [
      [9, "stun"],
      [10, "shuffle"],
    ],
    immunities: [],
  },
  {
    id: "hero_stat:core:h01:p002:front",
    name: "CRUSADER",
    level: 3,
    resistances: ["stun", "debuff"],
    immunities: ["shuffle"],
  },
  {
    id: "hero_stat:core:h02:p003:back",
    name: "HELLION",
    level: 2,
    resistances: [[10, "bleed"], "blight"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h02:p004:front",
    name: "HELLION",
    level: 3,
    resistances: ["stun", [11, "bleed"], "blight"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h04:p007:back",
    name: "HIGHWAYMAN",
    level: 2,
    resistances: ["stun", "bleed"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h04:p008:front",
    name: "HIGHWAYMAN",
    level: 3,
    resistances: ["stun", [12, "bleed"], "blight"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h05:p009:back",
    name: "VESTAL",
    level: 2,
    resistances: ["stun", "bleed"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h05:p010:front",
    name: "VESTAL",
    level: 3,
    resistances: ["stun", "bleed"],
    immunities: ["disease"],
  },
  {
    id: "hero_stat:core:h03:p005:back",
    name: "BOUNTY HUNTER",
    level: 2,
    resistances: ["stun", "debuff"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h03:p006:front",
    name: "BOUNTY HUNTER",
    level: 3,
    resistances: ["stun", [11, "debuff"], "bleed"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h07:p013:back",
    name: "PLAGUE DOCTOR",
    level: 2,
    resistances: ["blight"],
    immunities: ["disease"],
  },
  {
    id: "hero_stat:core:h07:p014:front",
    name: "PLAGUE DOCTOR",
    level: 3,
    resistances: [],
    immunities: [[12, "blight"], "disease"],
  },
  {
    id: "hero_stat:core:h09:p017:back",
    name: "GRAVE ROBBER",
    level: 2,
    resistances: [[12, "blight"], "debuff"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h09:p018:front",
    name: "GRAVE ROBBER",
    level: 3,
    resistances: ["bleed", [14, "blight"], "debuff"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h10:p019:back",
    name: "OCCULTIST",
    level: 2,
    resistances: ["bleed", [10, "debuff"]],
    immunities: [],
  },
  {
    id: "hero_stat:core:h10:p020:front",
    name: "OCCULTIST",
    level: 3,
    resistances: ["bleed", [14, "blight"], "debuff"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h08:p015:back",
    name: "ARBALEST",
    level: 2,
    resistances: ["stun", "shuffle"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h08:p016:front",
    name: "ARBALEST",
    level: 3,
    resistances: ["stun"],
    immunities: ["shuffle"],
  },
  {
    id: "hero_stat:core:h11:p022:front",
    name: "ABOMINATION",
    level: 2,
    resistances: ["stun", "blight"],
    immunities: [],
  },
  {
    id: "hero_stat:core:h11:p023:front",
    name: "ABOMINATION",
    level: 3,
    resistances: ["stun"],
    immunities: ["blight"],
  },
  {
    // （2026-11-08）：Antiquarian III 免疫 = 位移 + 疾病；左栏 Blight 抗性。
    id: "hero_stat:warrens:h15:p031:front",
    name: "ANTIQUARIAN",
    level: 3,
    resistances: ["blight"],
    immunities: [[11, "shuffle"], "disease"],
  },
];
// 按核对稿的印刷正背面逐卡记录。部分旧提取的图标与当前印刷版不同。
const reviewedHeroDefenceRows: readonly (readonly [
  id: string,
  name: string,
  level: number,
  resistances: HigherHeroDefence["resistances"],
  immunities: HigherHeroDefence["immunities"],
])[] = [
  ["hero_stat:warrens:h15:p030:front", "ANTIQUARIAN", 1, ["shuffle"], []],
  ["hero_stat:warrens:h15:p030:back", "ANTIQUARIAN", 2, ["stun", "shuffle"], []],
  ["hero_stat:warrens:h15:p031:front", "ANTIQUARIAN", 3, ["stun"], ["shuffle", "disease"]],
  ["hero_stat:core:h08:p015:front", "ARBALEST", 1, ["shuffle"], []],
  ["hero_stat:cove:h13:p026:front", "FLAGELLANT", 1, ["bleed"], []],
  ["hero_stat:cove:h13:p026:back", "FLAGELLANT", 2, ["shuffle", "bleed"], []],
  ["hero_stat:cove:h13:p027:front", "FLAGELLANT", 3, ["stun", "shuffle", "bleed"], []],
  ["hero_stat:weald:h17:p034:back", "HOUNDMASTER", 2, ["stun", "bleed"], []],
  ["hero_stat:weald:h17:p035:front", "HOUNDMASTER", 3, ["stun", "bleed", "blight"], []],
  ["hero_stat:core:h06:p011:back", "JESTER", 2, ["debuff", "bleed"], []],
  ["hero_stat:core:h06:p012:front", "JESTER", 3, ["debuff", "bleed", "blight"], []],
  ["hero_stat:warrens:h14:p028:front", "LEPER", 1, ["debuff"], []],
  ["hero_stat:warrens:h14:p028:back", "LEPER", 2, ["shuffle", "debuff"], []],
  ["hero_stat:warrens:h14:p029:front", "LEPER", 3, ["stun", "shuffle", "debuff"], []],
  ["hero_stat:cove:h12:p024:front", "MAN-AT-ARMS", 1, ["shuffle"], []],
  ["hero_stat:cove:h12:p024:back", "MAN-AT-ARMS", 2, ["shuffle", "bleed"], []],
  ["hero_stat:cove:h12:p025:front", "MAN-AT-ARMS", 3, ["stun", "shuffle", "bleed"], []],
  ["hero_stat:musketeer:h18:p036:front", "MUSKETEER", 1, ["shuffle"], []],
  ["hero_stat:musketeer:h18:p036:back", "MUSKETEER", 2, ["stun", "shuffle"], []],
  ["hero_stat:musketeer:h18:p037:front", "MUSKETEER", 3, ["stun"], ["shuffle"]],
  ["hero_stat:weald:h16:p032:back", "SHIELDBREAKER", 2, ["stun", "shuffle"], []],
  ["hero_stat:weald:h16:p033:front", "SHIELDBREAKER", 3, ["stun"], ["shuffle"]],
];
const reviewedHeroDefences = new Map(
  reviewedHeroDefenceRows.map(([id, name, level, resistances, immunities]) => [
    id,
    { name, level, resistances, immunities },
  ]),
);

function originalHigherDefence(id: string): HigherHeroDefence | undefined {
  const row = higherHeroDefenceApprovals.find((r) => r.id === id);
  return row
    ? {
        resistances: row.resistances.map((r) => (typeof r === "string" ? r : r[1])),
        immunities: row.immunities.map((r) => (typeof r === "string" ? r : r[1])),
        source: id.endsWith(":back") ? "print_back" : "print_front",
      }
    : undefined;
}
export function approvedHigherDefence(id: string): HigherHeroDefence | undefined {
  const row = reviewedHeroDefences.get(id);
  return row
    ? {
        resistances: [...row.resistances],
        immunities: [...row.immunities],
        source: id.endsWith(":back") ? "print_back" : "print_front",
      }
    : originalHigherDefence(id);
}

/** 复核批次以已核准卡身份区分。 */
export function isRevisedHigherDefence(id: string): boolean {
  return reviewedHeroDefences.has(id);
}

export function readHigherHeroDefence(
  card:
    | {
        id: string;
        face?: "front" | "back";
        name: string;
        level?: number;
        attributesVerified: boolean;
        rules?: { higherConditionDefence?: HigherHeroDefence | undefined } | undefined;
        annotation_higher_condition_defence?: HigherHeroDefence | undefined;
      }
    | undefined,
) {
  const got = card?.rules?.higherConditionDefence ?? card?.annotation_higher_condition_defence;
  if (!card?.attributesVerified || !higherHeroDefenceSchema.safeParse(got).success)
    return undefined;
  const row =
    reviewedHeroDefences.get(card.id) ??
    higherHeroDefenceApprovals.find((entry) => entry.id === card.id);
  if (
    !row ||
    card.name !== row.name ||
    card.level !== row.level ||
    (card.face !== undefined && !card.id.endsWith(`:${card.face}`))
  )
    return undefined;
  return sameJsonValue(got, approvedHigherDefence(card.id)) ||
    sameJsonValue(got, originalHigherDefence(card.id))
    ? got
    : undefined;
}
