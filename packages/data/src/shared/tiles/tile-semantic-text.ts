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

/** 校验卡面 `icons` 对效果行中引用的每个印刷图标哈希均至少保留同等出现次数。 */
export function hasEffectLineIcons(
  faceIcons: readonly { iconId: string }[],
  lines: readonly string[],
): boolean {
  const needed = new Map<string, number>();
  for (const line of lines) {
    for (const match of line.matchAll(ICON_TOKEN_GLOBAL)) {
      const hash = match[1]!;
      needed.set(hash, (needed.get(hash) ?? 0) + 1);
    }
  }
  const actual = new Map<string, number>();
  for (const icon of faceIcons) {
    actual.set(icon.iconId, (actual.get(icon.iconId) ?? 0) + 1);
  }
  for (const [hash, count] of needed) {
    if ((actual.get(hash) ?? 0) < count) return false;
  }
  return true;
}

/** 统计卡面 `icons` 中经表 B → 表 A 解析为指定语义 key 的数量。 */
export function countTileSemanticIcons(
  faceIcons: readonly { iconId: string }[],
  semanticKey: string,
): number {
  let count = 0;
  for (const icon of faceIcons) {
    const resolved = resolveGlyphEffect(icon.iconId);
    if (resolved.kind === "semantic" && resolved.effect.key === semanticKey) count += 1;
  }
  return count;
}
