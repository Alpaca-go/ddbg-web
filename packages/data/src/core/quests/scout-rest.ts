import { z } from "zod";
import { basicQuests } from "./basic-quests";
import type { BasicQuestId } from "./basic-quests";

/** QUEST：已接通任务的休息点数；R15休息后弃柴火。 */
export const SCOUT_REST_POINTS = 8;
export const restPoints = (id: BasicQuestId): number => {
  const printed = basicQuests.find((q) => q.id === id)!.restPoints;
  if (printed === null) throw new Error(`任务 ${id} 无印刷休息点，不能推算 scout 休息预算`);
  return printed;
};
/** 旧命令未登记印刷口径时，Searching in the Dark 沿用其已发布的 8 点分配。 */
export function scoutRestBudget(
  rest: Pick<ScoutRest, "questId" | "restPointOverride" | "printedRestBudget">,
): number {
  return (
    rest.restPointOverride ??
    (rest.questId === "quest:weald:p008" && !rest.printedRestBudget ? 8 : restPoints(rest.questId))
  );
}

const wiredQuestIds = basicQuests.map((q) => q.id) as [BasicQuestId, ...BasicQuestId[]];

export const scoutRestSchema = z
  .strictObject({
    questId: z.enum(wiredQuestIds),
    used: z.boolean(),
    restPointOverride: z.union([z.literal(4), z.literal(8)]).optional(),
    printedRestBudget: z.literal(true).optional(),
    plan: z
      .strictObject({
        mode: z.enum(["collective", "equal"]),
        spend: z
          .array(
            z.strictObject({
              heroId: z.string().min(1),
              heal: z.int().min(0).max(12),
              stress: z.int().min(0).max(12),
            }),
          )
          .length(4),
      })
      .optional(),
  })
  .superRefine((rest, ctx) => {
    const spend = rest.plan?.spend ?? [];
    const total = spend.reduce((n, s) => n + s.heal + s.stress, 0);
    const budget = scoutRestBudget(rest);
    if (
      (rest.printedRestBudget && rest.questId !== "quest:weald:p008") ||
      total > budget ||
      (rest.used ? total !== budget : total === budget) ||
      new Set(spend.map((s) => s.heroId)).size !== spend.length ||
      (rest.plan?.mode === "equal" && spend.some((s) => s.heal + s.stress > budget / 4))
    )
      ctx.addIssue({ code: "custom", message: "柴火 / 休息分配不守恒" });
  });
export type ScoutRest = z.infer<typeof scoutRestSchema>;
