import { z } from "zod";
import { normalizedMonsterMediumFileSchema } from "../../shared/schema";
import {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
} from "./monster-identities";
import { normalizedMonsterLargeFileSchema } from "../../shared/schema";

export const COVE_PELAGIC_GROUPER_CARD_ID = "monster_medium:cove:p007";
export const COVE_PELAGIC_SHAMAN_CARD_ID = "monster_medium:cove:p001";
export const COVE_LEVEL_ONE_COMBAT_CARD_IDS: readonly string[] = [
  COVE_PELAGIC_SHAMAN_CARD_ID,
  "monster_medium:cove:p004",
  COVE_PELAGIC_GROUPER_CARD_ID,
  "monster_medium:cove:p010",
  "monster_medium:cove:p013",
  "monster_medium:cove:p016",
];
export const COVE_SQUIFFY_GHAST_CARD_ID = "monster_medium:cove:p020";
export const COVE_LEVEL_TWO_COMBAT_CARD_IDS: readonly string[] = [
  "monster_large:cove:p001",
  "monster_large:cove:p002",
];

const instanceSchema = z.strictObject({
  instanceId: z.string().regex(/^monster-deck:cove:p\d{3}$/),
  cardId: z.string().regex(/^monster_medium:cove:p\d{3}$/),
  edge: z.enum(["front", "back"]),
  stanceSlots: z.literal(1),
  combatReady: z.boolean(),
});

/** R9–C1：medium 六种 I 级普通怪共 17 张印刷实体，无大型映射副本。 */
export const coveLevelOneMonsterInstancesSchema = z
  .array(instanceSchema)
  .length(17)
  .superRefine((instances, ctx) => {
    if (
      instances.some(
        (entry) => entry.combatReady && !COVE_LEVEL_ONE_COMBAT_CARD_IDS.includes(entry.cardId),
      )
    )
      ctx.addIssue({ code: "custom", message: "Cove I 级实体包含未经核准的战斗卡" });
    if (new Set(instances.map((entry) => entry.instanceId)).size !== 17)
      ctx.addIssue({ code: "custom", message: "Cove I 级实体不可重复或截断" });
    const pages = instances
      .map((entry) => Number(entry.instanceId.slice("monster-deck:cove:p".length)))
      .sort((a, b) => a - b);
    if (pages.join(",") !== "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17")
      ctx.addIssue({ code: "custom", message: "Cove I 级必须覆盖印刷 p001–p017 实体页" });
  });

export type CoveLevelOneMonsterInstance = z.infer<typeof instanceSchema>;

/** 从已核准身份目录构造未洗牌当地实例；不读取战斗数值或技能结算。 */
export function buildCoveLevelOneMonsterInstances(
  mediumInput: unknown,
): CoveLevelOneMonsterInstance[] {
  const medium = normalizedMonsterMediumFileSchema.parse(mediumInput);
  if (
    medium.sources.raw !== "extract/extension/cove/raw/monster_medium.json" ||
    medium.sources.parsed !== "extract/extension/cove/parsed/monster_medium.json"
  )
    throw new Error("Cove 怪物牌堆来源不符");
  const expectedIds = new Set<string>(COVE_LEVEL_ONE_MONSTER_IDENTITIES.map((entry) => entry.id));
  const allowedIds = new Set<string>([
    ...expectedIds,
    ...COVE_HIGHER_MONSTER_IDENTITIES.filter((e) => e.id.startsWith("monster_medium:")).map(
      (e) => e.id,
    ),
  ]);
  const levelOneCards = medium.cards.filter((card) => card.level === 1);
  if (
    medium.cards.some((card) => !allowedIds.has(card.id)) ||
    levelOneCards.length !== COVE_LEVEL_ONE_MONSTER_IDENTITIES.length ||
    levelOneCards.some((card) => !expectedIds.has(card.id))
  )
    throw new Error("Cove 怪物牌堆目录缺卡或混入未登记实体");
  const instances = levelOneCards.flatMap((card) => {
    const edges = card.type_position_tags.filter((tag) => tag === "Front" || tag === "Back");
    if (edges.length !== 1 || card.copies !== card.pages.length)
      throw new Error(`Cove 抽牌卡部署身份不符：${card.id}`);
    const edge = edges[0] === "Back" ? ("back" as const) : ("front" as const);
    if (card.type_position_tags.includes("Large"))
      throw new Error(`Cove I 级普通牌堆不得登记大型映射：${card.id}`);
    return card.pages.map((page) => ({
      instanceId: `monster-deck:cove:p${String(page).padStart(3, "0")}`,
      cardId: card.id,
      edge,
      stanceSlots: 1 as const,
      combatReady: COVE_LEVEL_ONE_COMBAT_CARD_IDS.includes(card.id),
    }));
  });
  return coveLevelOneMonsterInstancesSchema.parse(instances);
}

const higherInstanceSchema = z.strictObject({
  instanceId: z.string().regex(/^monster-deck:cove:p\d{3}$/),
  cardId: z.string().regex(/^monster_(medium|large):cove:p\d{3}$/),
  edge: z.enum(["front", "back"]),
  stanceSlots: z.union([z.literal(1), z.literal(2)]),
  combatReady: z.boolean(),
});

/** R9–C1：II／III 当地实体清单；Uca Major 参考卡按印刷页映射两张大型战斗卡。 */
export function coveHigherMonsterInstancesSchema(level: 2 | 3) {
  const pages = level === 2 ? [18, 19] : [20, 21, 22];
  return z
    .array(higherInstanceSchema)
    .length(pages.length)
    .superRefine((instances, ctx) => {
      const cardIds =
        level === 2
          ? COVE_LEVEL_TWO_COMBAT_CARD_IDS
          : ([
              COVE_SQUIFFY_GHAST_CARD_ID,
              COVE_SQUIFFY_GHAST_CARD_ID,
              COVE_SQUIFFY_GHAST_CARD_ID,
            ] as const);
      const stanceSlots = level === 2 ? ([2, 2] as const) : ([1, 1, 1] as const);
      const edges =
        level === 2 ? (["front", "front"] as const) : (["back", "back", "back"] as const);
      const expected = pages.map((page, index) => ({
        instanceId: `monster-deck:cove:p${String(page).padStart(3, "0")}`,
        cardId: cardIds[index]!,
        edge: edges[index]!,
        stanceSlots: stanceSlots[index]!,
      }));
      if (
        new Set(instances.map((entry) => entry.instanceId)).size !== pages.length ||
        expected.some(
          (entry) =>
            !instances.some(
              (row) =>
                row.instanceId === entry.instanceId &&
                row.cardId === entry.cardId &&
                row.edge === entry.edge &&
                row.stanceSlots === entry.stanceSlots,
            ),
        )
      )
        ctx.addIssue({ code: "custom", message: "Cove 高等级实体、副本或部署身份不符" });
    });
}

export type CoveHigherMonsterInstance = z.infer<typeof higherInstanceSchema>;

/** II 级参考卡白色 p18→大型 p1、黑色 p19→大型 p2，III 级 p20–22 使用同一张 Squiffy Ghast 战斗卡。 */
export function buildCoveHigherMonsterInstances(
  level: 2 | 3,
  mediumInput: unknown,
  largeInput: unknown,
): CoveHigherMonsterInstance[] {
  if (level !== 2 && level !== 3) throw new Error("Cove 高等级仅支持 II／III");
  const medium = normalizedMonsterMediumFileSchema.parse(mediumInput);
  const large = normalizedMonsterLargeFileSchema.parse(largeInput);
  if (
    medium.sources.raw !== "extract/extension/cove/raw/monster_medium.json" ||
    medium.sources.parsed !== "extract/extension/cove/parsed/monster_medium.json" ||
    large.sources.raw !== "extract/extension/cove/raw/monster_large.json" ||
    large.sources.parsed !== "extract/extension/cove/parsed/monster_large.json"
  )
    throw new Error("Cove 高等级怪物牌堆来源不符");
  const mediumIds = new Set<string>(
    COVE_HIGHER_MONSTER_IDENTITIES.filter(
      (entry) => entry.level === level && entry.id.startsWith("monster_medium:"),
    ).map((entry) => entry.id),
  );
  const mediumCards = medium.cards.filter((card) => mediumIds.has(card.id) && card.level === level);
  const largeCards = large.cards.filter((card) => card.level === level);
  if (level === 2) {
    if (mediumCards.length !== 1 || largeCards.length !== 2)
      throw new Error("Cove II 怪物目录缺卡或混入未登记实体");
    const reference = mediumCards[0]!;
    if (
      "card_kind" in reference &&
      reference.card_kind === "large_monster_reference" &&
      reference.id === "monster_medium:cove:p018" &&
      reference.copies === 2 &&
      reference.pages.length === 2
    ) {
      const combatByPage = new Map<number, (typeof largeCards)[number]>([
        [18, largeCards.find((card) => card.id === "monster_large:cove:p001")!],
        [19, largeCards.find((card) => card.id === "monster_large:cove:p002")!],
      ]);
      const instances = reference.pages.map((page) => {
        const combat = combatByPage.get(page);
        if (!combat) throw new Error(`Cove II Uca Major 参考卡页映射缺失：p${page}`);
        const edges = reference.type_position_tags.filter(
          (tag) => tag === "Front" || tag === "Back",
        );
        if (edges.length !== 1 || edges[0] !== "Front")
          throw new Error("Cove II Uca Major 参考卡部署身份不符");
        return {
          instanceId: `monster-deck:cove:p${String(page).padStart(3, "0")}`,
          cardId: combat.id,
          edge: "front" as const,
          stanceSlots: 2 as const,
          combatReady: true,
        };
      });
      return coveHigherMonsterInstancesSchema(2).parse(instances);
    }
    throw new Error("Cove II 怪物目录身份不符");
  }
  const squiffy = mediumCards.find((card) => card.id === COVE_SQUIFFY_GHAST_CARD_ID);
  if (!squiffy || squiffy.copies !== 3 || squiffy.pages.length !== 3)
    throw new Error("Cove III 怪物目录缺卡或份数不符");
  const edges = squiffy.type_position_tags.filter((tag) => tag === "Front" || tag === "Back");
  if (edges.length !== 1 || edges[0] !== "Back")
    throw new Error("Cove III Squiffy Ghast 部署身份不符");
  const instances = squiffy.pages.map((page) => ({
    instanceId: `monster-deck:cove:p${String(page).padStart(3, "0")}`,
    cardId: squiffy.id,
    edge: "back" as const,
    stanceSlots: 1 as const,
    combatReady: true as const,
  }));
  return coveHigherMonsterInstancesSchema(3).parse(instances);
}
