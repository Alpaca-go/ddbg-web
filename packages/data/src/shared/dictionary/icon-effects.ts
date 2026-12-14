import { z } from "zod";
import rawCatalog from "../../../dictionary/icon-effects.json";
import { curioEffectSchema, type CurioEffect } from "../curios/curio";
import { STATUS_KINDS } from "../status-kinds";

/** 语义与效果解释表允许的 6 类角色（抗性/免疫由所在栏位决定，不再另分 resist 角色）。 */
export const ICON_ROLES = [
  "effect",
  "stat",
  "target",
  "stance",
  "resource",
  "board_and_rule",
] as const;

/** 过渡期旧语义 key 到规范表 A key 的单向映射，待 Stage 5 发布层切完后移除。 */
export const LEGACY_SEMANTIC_KEY_ALIASES: Readonly<Record<string, string>> = {
  bleed_resist: "bleed",
  blight_resist: "blight",
  debuff_resist: "debuff",
  shuffle_resist: "shuffle",
  crit_damage: "damage",
  loot_token_placement: "loot_token",
  draw_positive_quirk: "positive_quirk",
  draw_negative_quirk: "negative_quirk",
  occupancy_pips_with_area_marker: "occupancy_pips",
  occupancy_pips_with_high_ground: "occupancy_pips",
  occupancy_pips_with_high_ground_and_area_marker: "occupancy_pips",
  stance_aggressive_lit: "stance_aggressive",
  stance_aggressive_monster_slot: "stance_aggressive",
  stance_defensive_lit: "stance_defensive",
  stance_defensive_monster_slot: "stance_defensive",
  stance_defensive_large_monster: "stance_defensive",
  stance_defensive_inline: "stance_defensive",
  stance_ranged_lit: "stance_ranged",
  stance_ranged_monster_slot: "stance_ranged",
  stance_ranged_large_monster: "stance_ranged",
  stance_ranged_inline: "stance_ranged",
  stance_support_lit: "stance_support",
  stance_support_monster_slot: "stance_support",
  stance_support_inline: "stance_support",
};

/** 过渡期旧 key 到表 A artIgnoreKeys 类别的映射（涵盖暗灯姿态与板块起始部署位）。 */
export const LEGACY_ART_IGNORE_ALIASES: Readonly<Record<string, string>> = {
  stance_aggressive_unlit: "stance_unlit",
  stance_defensive_unlit: "stance_unlit",
  stance_ranged_unlit: "stance_unlit",
  stance_support_unlit: "stance_unlit",
  start_any_defensive: "tile_start_marker",
  start_hero_aggressive: "tile_start_marker",
  start_hero_any: "tile_start_marker",
  start_hero_defensive: "tile_start_marker",
  start_hero_ranged: "tile_start_marker",
  start_hero_support: "tile_start_marker",
  start_monster_aggressive: "tile_start_marker",
  start_monster_any: "tile_start_marker",
  start_monster_defensive: "tile_start_marker",
  start_monster_ranged: "tile_start_marker",
  start_monster_support: "tile_start_marker",
};

export const iconRoleSchema = z.enum(ICON_ROLES);
export type IconRole = z.infer<typeof iconRoleSchema>;

const semanticKeySchema = z.string().regex(/^[a-z0-9_]+$/);

export const iconDisplaySchema = z.strictObject({
  en: z.string().min(1),
  zh: z.string().min(1),
  summaryZh: z.string().min(1),
});
export type IconDisplay = Readonly<z.infer<typeof iconDisplaySchema>>;

const statusKindSchema = z.enum(STATUS_KINDS as [string, ...string[]]);

export const iconEffectSpecSchema = z.discriminatedUnion("primitive", [
  z.strictObject({
    primitive: z.literal("apply_status"),
    status: statusKindSchema,
    params: z.array(z.enum(["amount", "duration", "target", "details"])).min(1),
    curioDefault: curioEffectSchema.optional(),
  }),
  z.strictObject({
    primitive: z.literal("shuffle"),
    params: z.array(z.enum(["direction", "distance", "target"])).min(1),
  }),
  z.strictObject({
    primitive: z.literal("deal_damage"),
    params: z.array(z.enum(["amount", "target"])).min(1),
  }),
  z.strictObject({
    primitive: z.literal("suffer_wound"),
    params: z.array(z.enum(["amount", "target"])).min(1),
  }),
  z.strictObject({
    primitive: z.literal("heal"),
    params: z.array(z.enum(["amount", "target"])).min(1),
  }),
  z.strictObject({
    primitive: z.literal("change_stress"),
    params: z.array(z.enum(["amount", "target"])).min(1),
    curioDefault: z.strictObject({ type: z.literal("stress"), amount: z.literal(1) }),
  }),
  z.strictObject({
    primitive: z.literal("change_light"),
    params: z.array(z.enum(["delta"])).min(1),
  }),
  z.strictObject({
    primitive: z.literal("change_gold"),
    params: z.array(z.enum(["amount"])).min(1),
    curioAmountOptions: z.tuple([z.literal(5), z.literal(10)]),
  }),
  z.strictObject({
    primitive: z.literal("draw_disease"),
    params: z.array(z.enum(["count"])).min(1),
    curioDefault: z.strictObject({ type: z.literal("drawDisease"), count: z.literal(1) }),
  }),
  z.strictObject({
    primitive: z.literal("draw_quirk"),
    polarity: z.enum(["positive", "negative"]),
    params: z.array(z.enum(["count"])).min(1),
    curioDefault: z.strictObject({
      type: z.literal("drawQuirk"),
      polarity: z.enum(["positive", "negative"]),
      count: z.literal(1),
    }),
  }),
  z.strictObject({
    primitive: z.literal("draw_trinket"),
    params: z.array(z.enum(["count"])).min(1),
    curioDefault: z.strictObject({ type: z.literal("drawTrinket"), count: z.literal(1) }),
  }),
  z.strictObject({
    primitive: z.literal("roll_provision"),
    params: z.array(z.enum(["count"])).min(1),
    curioDefault: z.strictObject({ type: z.literal("rollProvision"), count: z.literal(1) }),
  }),
  z.strictObject({
    primitive: z.literal("summon_monster"),
    params: z.array(z.enum(["monster", "count"])).min(1),
  }),
]);
export type IconEffectSpec = Readonly<z.infer<typeof iconEffectSpecSchema>>;

export const iconEffectEntrySchema = z
  .strictObject({
    key: semanticKeySchema,
    role: iconRoleSchema,
    display: iconDisplaySchema,
    effect: iconEffectSpecSchema.optional(),
  })
  .superRefine((entry, ctx) => {
    if (entry.role === "effect" && !entry.effect) {
      ctx.addIssue({
        code: "custom",
        path: ["effect"],
        message: "effect 角色必须声明 effect 原语",
      });
    }
    if (entry.role !== "effect" && entry.effect) {
      ctx.addIssue({
        code: "custom",
        path: ["effect"],
        message: "非 effect 角色不得附加可执行 effect 原语",
      });
    }
    if (
      entry.effect?.primitive === "apply_status" &&
      entry.effect.curioDefault &&
      (entry.effect.curioDefault.type !== "status" ||
        entry.effect.curioDefault.kind !== entry.effect.status)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["effect", "curioDefault"],
        message: "状态词条的 Curio 默认效果必须与该状态种类一致",
      });
    }
    if (
      entry.effect?.primitive === "draw_quirk" &&
      entry.effect.curioDefault.polarity !== entry.effect.polarity
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["effect", "curioDefault"],
        message: "怪癖词条的 Curio 默认极性必须与词条极性一致",
      });
    }
  });
export type IconEffectEntry = Readonly<z.infer<typeof iconEffectEntrySchema>>;

export const iconEffectsCatalogSchema = z
  .strictObject({
    schema: z.literal("ddbg-icon-effects-v1"),
    artIgnoreKeys: z.array(semanticKeySchema).min(1),
    entries: z.array(iconEffectEntrySchema).min(1),
  })
  .superRefine((catalog, ctx) => {
    const entryKeys = new Set<string>();
    for (const [index, entry] of catalog.entries.entries()) {
      if (entryKeys.has(entry.key)) {
        ctx.addIssue({
          code: "custom",
          path: ["entries", index, "key"],
          message: `语义 key 重复：${entry.key}`,
        });
      }
      entryKeys.add(entry.key);
    }
    const artKeys = new Set<string>();
    for (const [index, key] of catalog.artIgnoreKeys.entries()) {
      if (artKeys.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["artIgnoreKeys", index],
          message: `artIgnoreKeys 重复：${key}`,
        });
      }
      if (entryKeys.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["artIgnoreKeys", index],
          message: `语义 key 不得同时出现在 entries 与 artIgnoreKeys：${key}`,
        });
      }
      artKeys.add(key);
    }
  });
export type IconEffectsCatalog = Readonly<z.infer<typeof iconEffectsCatalogSchema>>;

let cachedCatalog: IconEffectsCatalog | undefined;
let cachedByKey: ReadonlyMap<string, IconEffectEntry> | undefined;
let cachedArtIgnore: ReadonlySet<string> | undefined;

/** 加载并校验全仓共用的语义与效果解释表（表 A）。 */
export function loadIconEffectsCatalog(): IconEffectsCatalog {
  if (!cachedCatalog) {
    cachedCatalog = iconEffectsCatalogSchema.parse(rawCatalog);
  }
  return cachedCatalog;
}

function getEntryMap(): ReadonlyMap<string, IconEffectEntry> {
  if (!cachedByKey) {
    cachedByKey = new Map(loadIconEffectsCatalog().entries.map((entry) => [entry.key, entry]));
  }
  return cachedByKey;
}

function getArtIgnoreSet(): ReadonlySet<string> {
  if (!cachedArtIgnore) {
    cachedArtIgnore = new Set(loadIconEffectsCatalog().artIgnoreKeys);
  }
  return cachedArtIgnore;
}

/** 将历史合并/更名前的语义 key 规范化到表 A 现行 key。 */
export function canonicalSemanticKey(key: string): string {
  return Object.hasOwn(LEGACY_SEMANTIC_KEY_ALIASES, key) ? LEGACY_SEMANTIC_KEY_ALIASES[key]! : key;
}

/** 按语义 key 严格判断是否为表 A 现行正式词条（不含过渡期旧别名）。 */
export function hasIconEffect(key: string): boolean {
  return getEntryMap().has(key);
}

/** 按语义 key 查询解释表条目（自动兼容过渡期旧别名）；未登记或已归入美术忽略项时返回 undefined。 */
export function getIconEffect(key: string): IconEffectEntry | undefined {
  return getEntryMap().get(canonicalSemanticKey(key));
}

/** 强制按语义 key 获取解释表条目，供构建器与校验流程使用。 */
export function requireIconEffect(key: string): IconEffectEntry {
  const entry = getIconEffect(key);
  if (!entry) throw new Error(`语义效果解释表缺少词条：${key}`);
  return entry;
}

/** 判断语义 key 是否属于应过滤的美术/排版忽略项（含过渡期旧 key 别名）。 */
export function isArtIgnoreKey(key: string): boolean {
  const mapped = Object.hasOwn(LEGACY_ART_IGNORE_ALIASES, key)
    ? LEGACY_ART_IGNORE_ALIASES[key]!
    : key;
  return getArtIgnoreSet().has(mapped);
}

/** 获取前端或日志展示所需的中英文名称与规则提示。 */
export function resolveIconDisplay(key: string): IconDisplay | undefined {
  return getIconEffect(key)?.display;
}

/** 由语义效果解释表实例化 Curio 效果；金币需显式传入卡面面额（5 或 10）。 */
export function buildCurioEffectFromIcon(
  key: string,
  options?: { readonly amount?: 5 | 10 },
): CurioEffect {
  const entry = requireIconEffect(key);
  const spec = entry.effect;
  if (!spec) throw new Error(`语义词条不是可执行效果，无法生成 Curio 效果：${key}`);
  if (spec.primitive === "change_gold") {
    const amount = options?.amount;
    if (amount === undefined || !spec.curioAmountOptions.includes(amount)) {
      throw new Error(`金币 Curio 效果必须指定有效面额（5 或 10）：${key}`);
    }
    return curioEffectSchema.parse({ type: "gold", amount });
  }
  if ("curioDefault" in spec && spec.curioDefault) {
    return curioEffectSchema.parse(spec.curioDefault);
  }
  throw new Error(`语义词条未定义 Curio 效果映射：${key}`);
}

/** 根据已核准的 Curio 效果反查表 A 语义 key。 */
export function curioIconKeyOfEffect(effect: CurioEffect): string {
  switch (effect.type) {
    case "stress":
      return "stress";
    case "gold":
      return "gold";
    case "status":
      return effect.kind;
    case "drawDisease":
      return "disease";
    case "drawQuirk":
      return `${effect.polarity}_quirk`;
    case "drawTrinket":
      return "draw_trinket";
    case "rollProvision":
      return "roll_for_provisions";
  }
}

/** 过渡期将表 A 角色映射回旧版 NormalizedIcon.kind，确保迁移期间发布目录逐字节稳定。 */
export function legacyIconKindOf(entry: IconEffectEntry): string {
  if (entry.key === "stress") return "stress";
  if (entry.key === "disease") return "disease";
  if (entry.key === "damage" || entry.key === "wound") {
    return "damage_type";
  }
  if (entry.key === "d10" || entry.key === "wild_face") {
    return "dice_face";
  }
  if (entry.effect?.primitive === "apply_status" || entry.effect?.primitive === "shuffle") {
    return "status";
  }
  if (entry.role === "stance") return "position";
  if (
    entry.role === "target" &&
    entry.key.startsWith("target_") &&
    entry.key !== "target_effects"
  ) {
    return "target";
  }
  return "other";
}
