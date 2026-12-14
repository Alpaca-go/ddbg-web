import { resolveGlyphEffect } from "./dictionary/glyph-map";
import type { IconDictionary, IconStatus } from "./dictionary/schema";
import { canonicalSemanticKey, isArtIgnoreKey } from "./dictionary/icon-effects";
import type { NormalizedIcon, Segment } from "./schema";

const TOKEN = /\{icon:([0-9a-f]{10})\}/g;

/** 构建期内部图标对象：保留原始哈希与 artIgnore 标记供印刷核对与 fixes 使用，发布前统一瘦身为 NormalizedIcon。 */
export type BuildIcon = NormalizedIcon & {
  readonly iconId: string;
  readonly artIgnore: boolean;
  readonly approval?: "card_position";
};

export type BuildSegment =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "icon"; readonly icon: BuildIcon };

export type IconLookup = {
  resolve: (iconId: string) => BuildIcon;
};

function namingOf(status: IconStatus): NormalizedIcon["naming"] {
  if (status === "confirmed" || status === "confirmed_rulebook") {
    return status;
  }
  return "unverified";
}

let cachedGlyphLookup: IconLookup | undefined;

/** 构建期唯一图标解析入口：由表 B（glyph-map.json）经表 A（icon-effects.json）解析 10 位印刷哈希。 */
export function createGlyphLookup(): IconLookup {
  if (!cachedGlyphLookup) {
    cachedGlyphLookup = {
      resolve(iconId: string): BuildIcon {
        const resolved = resolveGlyphEffect(iconId);
        if (resolved.kind === "semantic") {
          return {
            iconId,
            key: resolved.effect.key,
            naming: namingOf(resolved.glyph.status),
            ...(resolved.glyph.value !== undefined ? { value: resolved.glyph.value } : {}),
            artIgnore: false,
          };
        }
        if (resolved.kind === "art_ignore") {
          return {
            iconId,
            key: resolved.artCategory,
            naming:
              resolved.glyph.status === "confirmed_rulebook" ? "confirmed_rulebook" : "confirmed",
            ...(resolved.glyph.value !== undefined ? { value: resolved.glyph.value } : {}),
            artIgnore: true,
          };
        }
        return {
          iconId,
          key: null,
          naming: "unverified",
          artIgnore: false,
        };
      },
    };
  }
  return cachedGlyphLookup;
}

/** 过渡期兼容入口（将在 Stage 5B 随旧词典一并移除）；不传词典时直接走表 B + 表 A。 */
export function createIconLookup(dictionary?: IconDictionary): IconLookup {
  if (!dictionary) return createGlyphLookup();
  const byId = new Map(dictionary.icons.map((icon) => [icon.iconId, icon]));
  return {
    resolve(iconId: string): BuildIcon {
      const entry = byId.get(iconId);
      if (!entry) {
        return { iconId, key: null, naming: "unverified", artIgnore: false };
      }
      if (entry.status === "decor" || isArtIgnoreKey(entry.key)) {
        return {
          iconId: entry.iconId,
          key: entry.key,
          naming: "confirmed",
          ...(entry.value !== null ? { value: entry.value } : {}),
          artIgnore: true,
        };
      }
      const naming = namingOf(entry.status);
      if (naming === "unverified") {
        return { iconId: entry.iconId, key: null, naming: "unverified", artIgnore: false };
      }
      return {
        iconId: entry.iconId,
        key: canonicalSemanticKey(entry.key),
        naming,
        ...(entry.value !== null ? { value: entry.value } : {}),
        artIgnore: false,
      };
    },
  };
}

export function noteIcon(
  icon: Pick<BuildIcon, "naming" | "artIgnore">,
  reasons: Set<string>,
): void {
  if (!icon.artIgnore && icon.naming === "unverified") reasons.add("unverified_icon");
}

export function finishVerification(reasons: Set<string>): {
  unverified: boolean;
  reasons: string[];
} {
  const list = [...reasons].sort();
  return { unverified: list.length > 0, reasons: list };
}

/** 把 `{icon:<id>}` 换成构建期图标结果。文本片段原样保留，不解释旁边的数字。 */
export function resolveText(
  text: string,
  lookup: IconLookup,
  reasons: Set<string>,
): BuildSegment[] {
  const segments: BuildSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    const iconId = match[1];
    if (index > last) segments.push({ type: "text", text: text.slice(last, index) });
    if (iconId) {
      const icon = lookup.resolve(iconId);
      noteIcon(icon, reasons);
      segments.push({ type: "icon", icon });
    }
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
}

export function resolveLines(
  lines: readonly string[],
  lookup: IconLookup,
  reasons: Set<string>,
): BuildSegment[][] {
  return lines.map((line) => resolveText(line, lookup, reasons));
}

/**
 * 将含 `{icon:<10-hex>}` 的印刷行渲染为纯表 A 语义占位：
 * - `art_ignore` 直接省略；
 * - 未入表 B 的行首孤立图标与纯图标行省略，避免扩展房间小地图等装饰位刷屏；
 * - 嵌在正文句子中间的未入表 B 图标保留 `{unverified_icon}` 占位，不丢语境缺口提示。
 */
export function renderSemanticText(text: string, lookup: IconLookup = createGlyphLookup()): string {
  const rendered = text.replace(TOKEN, (_, iconId: string) => {
    const icon = lookup.resolve(iconId);
    if (icon.artIgnore) return "";
    if (icon.naming !== "unverified" && icon.key !== null) return `{${icon.key}}`;
    return "{unverified_icon}";
  });
  return rendered
    .replace(/ {2,}/g, " ")
    .trim()
    .replace(/^(?:\{unverified_icon\}\s*)+/, "")
    .trim();
}

export function renderSemanticLines(
  lines: readonly string[],
  lookup: IconLookup = createGlyphLookup(),
): string[] {
  return lines.map((line) => renderSemanticText(line, lookup)).filter((line) => line.length > 0);
}

/** 发布期将构建期图标瘦身为纯表 A 引用；art_ignore 图标返回 null 由调用方过滤。 */
export function toPublishedIcon(icon: NormalizedIcon | BuildIcon): NormalizedIcon | null {
  if ("artIgnore" in icon && icon.artIgnore) return null;
  if (icon.key !== null && isArtIgnoreKey(icon.key)) return null;
  if (icon.naming === "unverified") {
    return { key: null, naming: "unverified" };
  }
  return {
    key: icon.key,
    naming: icon.naming,
    ...(icon.value !== undefined ? { value: icon.value } : {}),
  };
}

export function publishIcons(icons: readonly (NormalizedIcon | BuildIcon)[]): NormalizedIcon[] {
  const result: NormalizedIcon[] = [];
  for (const icon of icons) {
    const published = toPublishedIcon(icon);
    if (published) result.push(published);
  }
  return result;
}

export function publishSegments(segments: readonly (Segment | BuildSegment)[]): Segment[] {
  const out: Segment[] = [];
  let removedAny = false;
  for (const segment of segments) {
    if (segment.type === "text") {
      if (removedAny && out.length > 0 && out[out.length - 1]!.type === "text") {
        const prev = out[out.length - 1] as { type: "text"; text: string };
        out[out.length - 1] = {
          type: "text",
          text: `${prev.text}${segment.text}`.replace(/ {2,}/g, " "),
        };
      } else {
        out.push({ type: "text", text: segment.text });
      }
      continue;
    }
    const published = toPublishedIcon(segment.icon);
    if (!published) {
      removedAny = true;
      continue;
    }
    out.push({ type: "icon", icon: published });
  }
  if (!removedAny) return out;
  if (out[0]?.type === "text") {
    const trimmed = out[0].text.replace(/^\s+/, "");
    if (trimmed) out[0] = { type: "text", text: trimmed };
    else out.shift();
  }
  if (out.length > 0 && out[out.length - 1]?.type === "text") {
    const last = out[out.length - 1] as { type: "text"; text: string };
    const trimmed = last.text.replace(/\s+$/, "");
    if (trimmed) out[out.length - 1] = { type: "text", text: trimmed };
    else out.pop();
  }
  return out;
}

export function publishLines(lines: readonly (readonly (Segment | BuildSegment)[])[]): Segment[][] {
  return lines.map(publishSegments);
}

export function publishNonEmptyLines(
  lines: readonly (readonly (Segment | BuildSegment)[])[],
): Segment[][] {
  return lines.map(publishSegments).filter((line) => line.length > 0);
}
