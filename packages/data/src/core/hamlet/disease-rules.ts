import type { DiseaseRule } from "./disease";

export type ApprovedDisease = {
  readonly name: string;
  readonly rule: DiseaseRule;
};

/**
 * 核心盒 11 张疾病的触发时机与效果参数，按印刷页序排列（`disease:pNNN` 即页号）。
 * 卡面未命名图标不反推规则；每条疾病的数值只在这里登记一次，构建器据此核对印刷，
 * 引擎按同一份规则结算。
 */
export const approvedDiseases: readonly ApprovedDisease[] = [
  {
    name: "Black Plague",
    rule: {
      trigger: "blightToApply",
      effects: [
        { type: "status", kind: "blight", amount: 1, duration: 2 },
        { type: "wounds", amount: 2, perHeroLevel: true },
      ],
    },
  },
  {
    name: "Bulimic",
    rule: {
      trigger: "foodConsumed",
      effects: [
        { type: "discardFood", count: 1, ifAny: true },
        { type: "stress", amount: 1 },
      ],
    },
  },
  {
    name: "Ennui",
    rule: {
      trigger: "resolveTested",
      effects: [{ type: "virtueChance", amount: -1 }],
    },
  },
  {
    name: "Hemophilia",
    rule: {
      trigger: "bleedToApply",
      effects: [
        { type: "status", kind: "bleed", amount: 1, duration: 2 },
        { type: "wounds", amount: 2, perHeroLevel: true },
      ],
    },
  },
  {
    name: "Lethargy",
    rule: {
      trigger: "moveAction",
      effects: [{ type: "wounds", amount: 1, perHeroLevel: true }],
    },
  },
  {
    name: "Syphilis",
    rule: {
      trigger: "damageTaken",
      effects: [{ type: "wounds", amount: 1, perHeroLevel: true }],
    },
  },
  {
    name: "Vertigo",
    rule: {
      trigger: "shuffled",
      effects: [{ type: "stress", amount: 2 }],
    },
  },
  {
    name: "The Worries",
    rule: {
      trigger: "stressSuffered",
      effects: [
        { type: "stress", amount: 1 },
        { type: "wounds", amount: 2, perHeroLevel: false },
      ],
    },
  },
  {
    name: "Creeping Cough",
    rule: {
      trigger: "rubbleResolved",
      effects: [{ type: "status", kind: "bleed", amount: 1, duration: 4 }],
    },
  },
  {
    name: "Tapeworm",
    rule: {
      trigger: "hungerResolved",
      effects: [{ type: "status", kind: "bleed", amount: 1, duration: 4 }],
    },
  },
  {
    name: "Spotted Fever",
    rule: {
      trigger: "damageTaken",
      effects: [{ type: "status", kind: "blight", amount: 1, duration: 2 }],
    },
  },
];

const DISEASE_ID = /^disease:p(\d{3})$/;

/** 按 canonical ID 取疾病规则；未知或未持有疾病没有规则。 */
export function diseaseRuleById(id: string | null | undefined): DiseaseRule | null {
  const match = typeof id === "string" ? DISEASE_ID.exec(id) : null;
  const index = match ? Number(match[1]) - 1 : -1;
  return approvedDiseases[index]?.rule ?? null;
}
