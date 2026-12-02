import { FANATIC_ACTIONS_PER_ROUND } from "../fanatic/fanatic";
import { COLLECTOR_ACTIONS_PER_ROUND } from "../collector/collector";
import { z } from "zod";
import { PROPHET_ACTIONS_PER_ROUND } from "../prophet/prophet";
import { NECROMANCER_ACTIONS_PER_ROUND } from "../necromancer/necromancer";

/** 遗迹 Boss 能力卡：印刷页、Boss、名称、等级与每轮行动数。 */
export type RuinsBossAbilityManifestEntry = {
  readonly page: number;
  readonly bossId: "necromancer" | "prophet" | "collector" | "fanatic";
  readonly name: string;
  readonly level: 1 | 2 | 3;
  readonly actionsPerRound: number;
};

export const ruinsBossAbilityManifest: readonly RuinsBossAbilityManifestEntry[] = [
  {
    page: 4,
    bossId: "necromancer",
    name: "Necromancer",
    level: 1,
    actionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  {
    page: 5,
    bossId: "necromancer",
    name: "Necromancer",
    level: 2,
    actionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  {
    page: 6,
    bossId: "necromancer",
    name: "Necromancer",
    level: 3,
    actionsPerRound: NECROMANCER_ACTIONS_PER_ROUND,
  },
  {
    page: 10,
    bossId: "prophet",
    name: "Prophet",
    level: 1,
    actionsPerRound: PROPHET_ACTIONS_PER_ROUND,
  },
  {
    page: 11,
    bossId: "prophet",
    name: "Prophet",
    level: 2,
    actionsPerRound: PROPHET_ACTIONS_PER_ROUND,
  },
  {
    page: 12,
    bossId: "prophet",
    name: "Prophet",
    level: 3,
    actionsPerRound: PROPHET_ACTIONS_PER_ROUND,
  },
  {
    page: 16,
    bossId: "collector",
    name: "Collector",
    level: 1,
    actionsPerRound: COLLECTOR_ACTIONS_PER_ROUND,
  },
  {
    page: 17,
    bossId: "collector",
    name: "Collector",
    level: 2,
    actionsPerRound: COLLECTOR_ACTIONS_PER_ROUND,
  },
  {
    page: 18,
    bossId: "collector",
    name: "Collector",
    level: 3,
    actionsPerRound: COLLECTOR_ACTIONS_PER_ROUND,
  },
  {
    page: 22,
    bossId: "fanatic",
    name: "Fanatic",
    level: 1,
    actionsPerRound: FANATIC_ACTIONS_PER_ROUND,
  },
  {
    page: 23,
    bossId: "fanatic",
    name: "Fanatic",
    level: 2,
    actionsPerRound: FANATIC_ACTIONS_PER_ROUND,
  },
  {
    page: 24,
    bossId: "fanatic",
    name: "Fanatic",
    level: 3,
    actionsPerRound: FANATIC_ACTIONS_PER_ROUND,
  },
];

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
    for (const [i, entry] of ruinsBossAbilityManifest.entries()) {
      const c = file.cards[i]!;
      if (
        !c ||
        c.id !== `boss_ability:p${String(entry.page).padStart(3, "0")}` ||
        c.sourcePage !== entry.page ||
        c.bossId !== entry.bossId ||
        c.name !== entry.name ||
        c.level !== entry.level ||
        c.actionsPerRound !== entry.actionsPerRound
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
