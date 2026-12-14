import { resolveGlyphEffect } from "../dictionary/glyph-map";

const ICON_TOKEN_GLOBAL = /\{icon:([a-f0-9]+)\}/g;

/** 经表 B → 表 A 将房间卡/板块卡行内的 `{icon:<hash>}` 渲染为可读语义占位符。 */
export function renderTileSemanticLine(line: string): string {
  return line.replace(ICON_TOKEN_GLOBAL, (_full, hash: string) => {
    const resolved = resolveGlyphEffect(hash);
    if (resolved.kind === "semantic") return `{${resolved.effect.key}}`;
    if (resolved.kind === "art_ignore") return `{${resolved.artCategory}}`;
    return `{unverified:${hash}}`;
  });
}

/** 剥离所有 `{icon:<hash>}` 占位符并规范空白，用于校验无额外规则正文。 */
export function stripIconTokens(line: string): string {
  return line.replace(ICON_TOKEN_GLOBAL, "").replace(/\s+/g, " ").trim();
}
