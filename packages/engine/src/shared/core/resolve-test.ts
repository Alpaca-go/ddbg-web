type TurnStartTrigger = {
  readonly rollMin: 1;
  readonly rollMax: number;
  readonly effect:
    | { readonly type: "stress"; readonly scope: "self" | "heroes"; readonly amount: number }
    | { readonly type: "buff"; readonly scope: "self" | "heroes"; readonly duration: number }
    | {
        readonly type: "heal" | "wounds";
        readonly scope: "self";
        readonly amount: number;
        readonly perHeroLevel: true;
      }
    | { readonly type: "consumeProvision"; readonly amount: 1 }
    | { readonly type: "stanceMove"; readonly forwardThrough: 5; readonly distance: 1 };
};

export type ResolveCard = {
  readonly id: string;
  readonly role: "virtue" | "affliction";
  readonly verification: { readonly unverified: boolean };
  readonly name?: string;
  readonly rules?: { readonly turnStart?: TurnStartTrigger };
};

/** 首次检定与再次达到 10 压力不同；已有卡（含墓园美德）不再掷骰。 */
export function resolvePressure(
  stress: number,
  tested: boolean,
  cardId: string | null,
  roll?: number,
  virtueThreshold = 2,
):
  | { type: "refused"; reason: string }
  | { type: "unchanged" }
  | { type: "heartAttack" }
  | { type: "needsRoll" }
  | { type: "draw"; role: ResolveCard["role"] } {
  if (!Number.isSafeInteger(stress) || stress < 0 || stress > 10 || typeof tested !== "boolean")
    return { type: "refused", reason: "压力 / 意志检定状态无效" };
  if (cardId !== null && (typeof cardId !== "string" || !cardId))
    return { type: "refused", reason: "意志卡 id 无效" };
  if (tested && !cardId) return { type: "refused", reason: "已检定英雄缺少意志卡" };
  if (stress < 10) return { type: "unchanged" };
  if (cardId) return { type: "heartAttack" };
  if (roll === undefined) return { type: "needsRoll" };
  if (!Number.isInteger(roll) || roll < 1 || roll > 10)
    return { type: "refused", reason: "意志骰面无效" };
  if (!Number.isInteger(virtueThreshold) || virtueThreshold < 0 || virtueThreshold > 2)
    return { type: "refused", reason: "美德阈值无效" };
  return { type: "draw", role: roll <= virtueThreshold ? "virtue" : "affliction" };
}
