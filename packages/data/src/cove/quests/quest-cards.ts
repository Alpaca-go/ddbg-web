import { printSourceIcon } from "../../shared/print-icons";
import { z } from "zod";
import {
  roomDistributionSchema,
  type RoomDistribution,
  type RoomTokenKind,
} from "../../core/tiles/dungeon-layout";

export const COVE_QUEST_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf";

/**
 * 底栏分布 hash → kind（R-048 / Kyries 2026-11-29 Cove 任务图标审阈；见 docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json）。
 * B5 `be78e95113`：DDBG·开发 2026-12-01 代批（lair）；不并入 Weald `1154a8a4d4`。
 */
export const COVE_QUEST_TOKEN_HASH: Readonly<Record<string, RoomTokenKind>> = {
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:7")]: "objective",
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:8")]: "empty",
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p003:front:7")]: "trap",
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p002:front:5")]: "curio",
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p002:front:8")]: "lair",
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p003:front:4")]: "empty",
  [printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:7")]: "dark",
  [printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:8")]: "curio",
  [printSourceIcon("extension/weald/raw/quest.json:quest:weald:p002:front:9")]: "treasure",
};

/** B3：p001 黑暗房重叠误检，展开为 canonical dark hash；不入典、不进 pending。 */
export const COVE_QUEST_FOOTER_OVERLAP_TO_CANONICAL: Readonly<Record<string, string>> = {
  [printSourceIcon("extension/cove/raw/quest.json:quest:cove:p001:front:10")]:
    printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:7"),
};

export const coveQuestCardSchema = z
  .strictObject({
    id: z.string().regex(/^quest:cove:p00[1-5]$/),
    name: z.string().min(1),
    level: z.literal(1),
    restPoints: z.int().positive(),
    printedLines: z.array(z.string()).min(1),
    specialRuleLines: z.array(z.string()),
    distribution: roomDistributionSchema,
    source: z.strictObject({
      front: z.literal(COVE_QUEST_FRONT),
      back: z.null(),
      page: z.int().min(1).max(5),
    }),
  })
  .superRefine((card, ctx) => {
    const expectedId = `quest:cove:p${String(card.source.page).padStart(3, "0")}`;
    if (card.id !== expectedId)
      ctx.addIssue({ code: "custom", path: ["id"], message: `${card.id} 与印刷页不一致` });
    if (card.distribution.questId !== card.id)
      ctx.addIssue({
        code: "custom",
        path: ["distribution", "questId"],
        message: "Cove 房间分布必须引用所属任务的 canonical ID",
      });
  });

export const coveQuestCardsSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-quest-cards-v1"),
    scope: z.literal("level_one_normal"),
    cards: z.array(coveQuestCardSchema).length(5),
  })
  .superRefine((file, ctx) => {
    const pages = file.cards.map((c) => c.source.page).sort((a, b) => a - b);
    if (pages.join() !== "1,2,3,4,5") {
      ctx.addIssue({ code: "custom", message: "I 级五张须为 FRONT p1–p5" });
    }
  });

export type CoveQuestCards = z.infer<typeof coveQuestCardsSchema>;

export function coveDistributionMatchesCatalog(
  distribution: RoomDistribution,
  template: RoomDistribution,
) {
  if (distribution.questId !== template.questId) return false;
  const actual = distribution.counts;
  const expected = template.counts;
  return (
    actual.length === expected.length &&
    expected.every((e) => actual.some((a) => a.kind === e.kind && a.count === e.count))
  );
}
