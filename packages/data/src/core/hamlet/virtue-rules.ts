import type { NormalizedVirtueAfflictionCard } from "../../shared/schema";

type TurnStart = NonNullable<NonNullable<NormalizedVirtueAfflictionCard["rules"]>["turnStart"]>;
type TurnEffect = TurnStart["effect"];

export type VirtueRole = "virtue" | "affliction";

export type ApprovedVirtue = {
  readonly id: string;
  readonly name: string;
  readonly role: VirtueRole;
  readonly rollMax: number;
  readonly effect: TurnEffect;
  /** 印刷效果行：用于核对同位置的骰面、图样与数值；全文卡另记整段。 */
  readonly printed: { readonly suffix: string } | { readonly fullText: string };
};

const heroes = "{target_hero}{target_hero}{target_hero}{target_hero}:";

/**
 * 核心盒 10 张美德 / 折磨卡的角色与回合开始触发，按印刷页序排列。
 * 卡面没有印 Virtue / Affliction；角色与触发参数只在这里登记一次，构建器据此核对
 * 印刷位置，引擎读构建出的 `rules.turnStart`。
 */
export const approvedVirtues: readonly ApprovedVirtue[] = [
  {
    id: "virtue_affliction:p001",
    name: "Stalwart",
    role: "virtue",
    rollMax: 3,
    effect: { type: "stress", scope: "self", amount: -2 },
    printed: { suffix: "Self{stress}-2" },
  },
  {
    id: "virtue_affliction:p002",
    name: "Courageous",
    role: "virtue",
    rollMax: 3,
    effect: { type: "stress", scope: "heroes", amount: -1 },
    printed: { suffix: `${heroes}{stress}-1` },
  },
  {
    id: "virtue_affliction:p003",
    name: "Focused",
    role: "virtue",
    rollMax: 5,
    effect: { type: "buff", scope: "self", duration: 2 },
    printed: { suffix: "Self{buff}2t" },
  },
  {
    id: "virtue_affliction:p004",
    name: "Powerful",
    role: "virtue",
    rollMax: 3,
    effect: { type: "buff", scope: "heroes", duration: 2 },
    printed: { suffix: `${heroes}{buff}2t` },
  },
  {
    id: "virtue_affliction:p005",
    name: "Vigorous",
    role: "virtue",
    rollMax: 3,
    effect: { type: "heal", scope: "self", amount: 3, perHeroLevel: true },
    printed: { suffix: "Self{heal}{heal}3/HeroLevel" },
  },
  {
    id: "virtue_affliction:p006",
    name: "Fearful",
    role: "affliction",
    rollMax: 2,
    effect: { type: "stress", scope: "self", amount: 2 },
    printed: { suffix: "Self{stress}+2" },
  },
  {
    id: "virtue_affliction:p007",
    name: "Selfish",
    role: "affliction",
    rollMax: 4,
    effect: { type: "consumeProvision", amount: 1 },
    printed: { suffix: "ConsumeoneProvision." },
  },
  {
    id: "virtue_affliction:p008",
    name: "Masochistic",
    role: "affliction",
    rollMax: 3,
    effect: { type: "wounds", scope: "self", amount: 2, perHeroLevel: true },
    printed: { suffix: "Self{wound}{wound}/HeroLevel" },
  },
  {
    id: "virtue_affliction:p009",
    name: "Hopeless",
    role: "affliction",
    rollMax: 3,
    effect: { type: "stress", scope: "heroes", amount: 1 },
    printed: { suffix: `${heroes}{stress}+1` },
  },
  {
    id: "virtue_affliction:p010",
    name: "Irrational",
    role: "affliction",
    rollMax: 10,
    effect: { type: "stanceMove", forwardThrough: 5, distance: 1 },
    printed: {
      fullText:
        "IrrationalAtthestartofyourturn:Move1{d10}{d10}1-5{result_table_arrow}Stanceforward.Move1{d10}{d10}6-10{result_table_arrow}Stancebackward.",
    },
  },
];

const byId = new Map<string, ApprovedVirtue>(
  approvedVirtues.map((card) => [card.id, card] as const),
);

/** 按 canonical ID 取角色与回合触发；未知 ID 没有结论。 */
export function virtueById(id: string | null | undefined): ApprovedVirtue | null {
  return typeof id === "string" ? (byId.get(id) ?? null) : null;
}
