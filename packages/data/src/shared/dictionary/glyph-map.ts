import { z } from "zod";
import rawGlyphMap from "../../../dictionary/glyph-map.json";
import { iconIdSchema } from "../extract/common";
import {
  getIconEffect,
  isArtIgnoreKey,
  loadIconEffectsCatalog,
  type IconEffectEntry,
} from "./icon-effects";
import { iconStatusSchema } from "./schema";

const semanticKeySchema = z.string().regex(/^[a-z0-9_]+$/);

export const glyphEntrySchema = z
  .strictObject({
    glyph: iconIdSchema,
    rank: z.int().positive(),
    target: z.union([z.literal("art_ignore"), semanticKeySchema, z.null()]),
    artCategory: semanticKeySchema.optional(),
    status: iconStatusSchema,
    source: z.string().min(1).optional(),
    value: z.int().optional(),
    valueInGlyph: z.literal(true).optional(),
  })
  .superRefine((entry, ctx) => {
    const unsettled =
      entry.status === "unreviewed" || entry.status === "unsure" || entry.status === "needs_review";
    if (unsettled) {
      if (entry.target !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["target"],
          message: "未核准或待审哈希的 target 必须为 null",
        });
      }
      if (entry.artCategory !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["artCategory"],
          message: "未核准哈希不得标记 artCategory",
        });
      }
      return;
    }
    if (entry.target === null) {
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message: "已确认或 decor 哈希必须归类到表 A 语义或 art_ignore",
      });
      return;
    }
    if (entry.target === "art_ignore") {
      if (!entry.artCategory) {
        ctx.addIssue({
          code: "custom",
          path: ["artCategory"],
          message: "art_ignore 哈希必须提供 artCategory",
        });
      }
      return;
    }
    if (entry.artCategory !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["artCategory"],
        message: "非 art_ignore 哈希不得携带 artCategory",
      });
    }
  });
export type GlyphEntry = Readonly<z.infer<typeof glyphEntrySchema>>;

export const glyphMapSchema = z
  .strictObject({
    schema: z.literal("ddbg-glyph-map-v1"),
    glyphCount: z.int().positive(),
    glyphs: z.array(glyphEntrySchema).min(1),
  })
  .superRefine((map, ctx) => {
    if (map.glyphCount !== map.glyphs.length) {
      ctx.addIssue({
        code: "custom",
        path: ["glyphCount"],
        message: `glyphCount (${map.glyphCount}) 与 glyphs 长度 (${map.glyphs.length}) 不一致`,
      });
    }
    const seen = new Set<string>();
    const catalog = loadIconEffectsCatalog();
    const semanticKeys = new Set(catalog.entries.map((entry) => entry.key));
    for (const [index, entry] of map.glyphs.entries()) {
      if (seen.has(entry.glyph)) {
        ctx.addIssue({
          code: "custom",
          path: ["glyphs", index, "glyph"],
          message: `哈希重复：${entry.glyph}`,
        });
      }
      seen.add(entry.glyph);
      if (entry.rank !== index + 1) {
        ctx.addIssue({
          code: "custom",
          path: ["glyphs", index, "rank"],
          message: `rank 不连续：期望 ${index + 1}，实际 ${entry.rank}`,
        });
      }
      if (
        entry.target === "art_ignore" &&
        entry.artCategory &&
        !isArtIgnoreKey(entry.artCategory)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["glyphs", index, "artCategory"],
          message: `artCategory 未在表 A artIgnoreKeys 登记：${entry.artCategory}`,
        });
      }
      if (entry.target && entry.target !== "art_ignore" && !semanticKeys.has(entry.target)) {
        ctx.addIssue({
          code: "custom",
          path: ["glyphs", index, "target"],
          message: `target 未在表 A icon-effects.json 登记：${entry.target}`,
        });
      }
    }
  });
export type GlyphMap = Readonly<z.infer<typeof glyphMapSchema>>;

export type ResolvedGlyph =
  | { readonly kind: "semantic"; readonly glyph: GlyphEntry; readonly effect: IconEffectEntry }
  | { readonly kind: "art_ignore"; readonly glyph: GlyphEntry; readonly artCategory: string }
  | { readonly kind: "unverified"; readonly glyph: GlyphEntry | null };

let cachedMap: GlyphMap | undefined;
let cachedByGlyph: ReadonlyMap<string, GlyphEntry> | undefined;

/** 加载并校验构建期印刷哈希归类表（表 B）。 */
export function loadGlyphMap(): GlyphMap {
  if (!cachedMap) {
    cachedMap = glyphMapSchema.parse(rawGlyphMap);
  }
  return cachedMap;
}

function getGlyphIndex(): ReadonlyMap<string, GlyphEntry> {
  if (!cachedByGlyph) {
    cachedByGlyph = new Map(loadGlyphMap().glyphs.map((entry) => [entry.glyph, entry]));
  }
  return cachedByGlyph;
}

/** 按 10 位印刷哈希查询表 B 归类条目。 */
export function resolveGlyph(glyph: string): GlyphEntry | undefined {
  return getGlyphIndex().get(glyph);
}

/** 一步完成「印刷哈希 → 表 B 归类 → 表 A 语义与效果条目」解析。 */
export function resolveGlyphEffect(glyph: string): ResolvedGlyph {
  const entry = resolveGlyph(glyph);
  if (!entry || entry.target === null) {
    return { kind: "unverified", glyph: entry ?? null };
  }
  if (entry.target === "art_ignore") {
    return { kind: "art_ignore", glyph: entry, artCategory: entry.artCategory! };
  }
  const effect = getIconEffect(entry.target);
  if (!effect) {
    return { kind: "unverified", glyph: entry };
  }
  return { kind: "semantic", glyph: entry, effect };
}
