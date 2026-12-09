import { z } from "zod";

const stances = ["aggressive", "defensive", "ranged", "support"] as const;

/** 与普通怪物 `stanceGroups.stances` 同一套枚举（进攻／防御／远程／支援）。 */
export const warrensSkillRequiredStancesSchema = z
  .array(z.enum(stances))
  .min(1)
  .superRefine((entries, ctx) => {
    const positions = entries.map((stance) => stances.indexOf(stance)).sort((a, b) => a - b);
    if (new Set(entries).size !== entries.length) {
      ctx.addIssue({ code: "custom", message: "所需姿态不得重复" });
      return;
    }
    if (positions.some((position, index) => index > 0 && position !== positions[index - 1]! + 1)) {
      ctx.addIssue({ code: "custom", message: "所需姿态必须相邻" });
    }
  });

/** 审阅稿「进攻，防御，远程，支援」。 */
export const WARRENS_SKILL_STANCES_ALL = ["aggressive", "defensive", "ranged", "support"] as const;

/** 审阅稿「进攻，防御，远程」（不含支援）。 */
export const WARRENS_SKILL_STANCES_NO_SUPPORT = ["aggressive", "defensive", "ranged"] as const;

export const WARRENS_REQUIRED_STANCES_ALL = warrensSkillRequiredStancesSchema.parse([
  ...WARRENS_SKILL_STANCES_ALL,
]);

export const WARRENS_REQUIRED_STANCES_NO_SUPPORT = warrensSkillRequiredStancesSchema.parse([
  ...WARRENS_SKILL_STANCES_NO_SUPPORT,
]);
