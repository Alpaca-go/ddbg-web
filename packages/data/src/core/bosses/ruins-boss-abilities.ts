import { FANATIC_ACTIONS_PER_ROUND } from "./fanatic/fanatic";
import { COLLECTOR_ACTIONS_PER_ROUND } from "./collector";
import { z } from "zod";
import { PROPHET_ACTIONS_PER_ROUND } from "./prophet";
import { NECROMANCER_ACTIONS_PER_ROUND } from "./necromancer";

export const ruinsBossAbilityManifest = [
  [4, "necromancer", "Necromancer", 1, NECROMANCER_ACTIONS_PER_ROUND],
  [5, "necromancer", "Necromancer", 2, NECROMANCER_ACTIONS_PER_ROUND],
  [6, "necromancer", "Necromancer", 3, NECROMANCER_ACTIONS_PER_ROUND],
  [10, "prophet", "Prophet", 1, PROPHET_ACTIONS_PER_ROUND],
  [11, "prophet", "Prophet", 2, PROPHET_ACTIONS_PER_ROUND],
  [12, "prophet", "Prophet", 3, PROPHET_ACTIONS_PER_ROUND],
  [16, "collector", "Collector", 1, COLLECTOR_ACTIONS_PER_ROUND],
  [17, "collector", "Collector", 2, COLLECTOR_ACTIONS_PER_ROUND],
  [18, "collector", "Collector", 3, COLLECTOR_ACTIONS_PER_ROUND],
  [22, "fanatic", "Fanatic", 1, FANATIC_ACTIONS_PER_ROUND],
  [23, "fanatic", "Fanatic", 2, FANATIC_ACTIONS_PER_ROUND],
  [24, "fanatic", "Fanatic", 3, FANATIC_ACTIONS_PER_ROUND],
] as const;

const sourcePrefix = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_Boss_Abilities_";
export const ruinsBossAbilitiesSchema = z
  .strictObject({
    schema: z.literal("ddbg-ruins-boss-abilities-v1"),
    textOnly: z.literal(true),
    cards: z
      .array(
        z.strictObject({
          id: z.string(),
          bossId: z.enum(["necromancer", "prophet", "collector", "fanatic"]),
          name: z.string(),
          level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
          actionsPerRound: z.int().positive(),
          sourcePage: z.int().positive(),
          front: z.strictObject({
            sourceFile: z.literal(`${sourcePrefix}FRONT.pdf`),
            textLines: z.array(z.string()).min(1),
          }),
          back: z.strictObject({
            sourceFile: z.literal(`${sourcePrefix}BACK.pdf`),
            textLines: z.array(z.string()).min(1),
          }),
        }),
      )
      .length(12),
  })
  .superRefine((file, ctx) => {
    for (const [i, [page, boss, name, level, actions]] of ruinsBossAbilityManifest.entries()) {
      const c = file.cards[i]!;
      if (
        !c ||
        c.id !== `boss_ability:p${String(page).padStart(3, "0")}` ||
        c.sourcePage !== page ||
        c.bossId !== boss ||
        c.name !== name ||
        c.level !== level ||
        c.actionsPerRound !== actions
      )
        ctx.addIssue({ code: "custom", message: "遗迹能力卡身份/等级/行动数不符" });
    }
  });
export type RuinsBossAbilities = z.infer<typeof ruinsBossAbilitiesSchema>;

/** 文字目录与战斗注册表独立；读卡不会启用任何规则。 */
export function readRuinsBossAbility(file: RuinsBossAbilities, bossId: string, level: number) {
  return ruinsBossAbilitiesSchema
    .parse(file)
    .cards.find((c) => c.bossId === bossId && c.level === level);
}
