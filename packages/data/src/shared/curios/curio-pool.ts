import { z } from "zod";
import {
  CURIO_FRONT,
  WEALD_CURIO_FRONT,
  WARRENS_CURIO_FRONT,
  curioCardSchema,
  curioCatalogSchema,
  wealdCurioCatalogSchema,
  coveCurioCatalogSchema,
  warrensCurioCatalogSchema,
  type CurioCard,
} from "./curio";

/** 核心 R9–R10、Weald W3、Cove C1：旗帜无地点图标的核心 p1–8 为通用卡。 */
export function curioPoolIdentity(
  input: CurioCard,
): "common" | "ruins" | "weald" | "cove" | "warrens" {
  const card = curioCardSchema.parse(input);
  if (card.source.front === CURIO_FRONT) return card.source.page <= 8 ? "common" : "ruins";
  if (card.source.front === WEALD_CURIO_FRONT) return "weald";
  if (card.source.front === WARRENS_CURIO_FRONT) return "warrens";
  return "cove";
}

const localCurioCatalogs = {
  weald: { name: "Weald", schema: wealdCurioCatalogSchema },
  cove: { name: "Cove", schema: coveCurioCatalogSchema },
  warrens: { name: "Warrens", schema: warrensCurioCatalogSchema },
};

type LocalCurioLocation = keyof typeof localCurioCatalogs;

/** 仅构造未洗牌目录。包选择、种子洗牌及存档由战役层负责。 */
export function locationCurioPool(
  core: readonly CurioCard[],
  target: { location: "ruins" } | { location: LocalCurioLocation; cards: readonly CurioCard[] },
): CurioCard[] {
  const cards = curioCatalogSchema.parse(core);
  if (target.location === "ruins") return cards;
  if (!Object.hasOwn(localCurioCatalogs, target.location)) throw new Error("尚未支持的奇物地点");
  return [
    ...cards.filter((card) => curioPoolIdentity(card) === "common"),
    ...localCurioCatalogs[target.location].schema.parse(target.cards),
  ];
}

/** 完整出征目录校验：不能用任意 24 张代替当地＋通用卡。 */
export function curioPoolSchemaForLocation(location: string) {
  if (location === "ruins") return curioCatalogSchema;
  if (!Object.hasOwn(localCurioCatalogs, location))
    throw new Error(`尚未支持的奇物地点：${location}`);
  const { name, schema } = localCurioCatalogs[location as LocalCurioLocation];
  return z
    .array(curioCardSchema)
    .length(24)
    .superRefine((cards, ctx) => {
      const common = cards.filter((card) => curioPoolIdentity(card) === "common");
      const local = cards.filter((card) => curioPoolIdentity(card) === location);
      if (
        common.length !== 8 ||
        new Set(common.map((card) => card.id)).size !== 8 ||
        !schema.safeParse(local).success
      )
        ctx.addIssue({
          code: "custom",
          message: `${name} 奇物必须完整包含 8 张通用和 16 张当地卡`,
        });
    });
}
