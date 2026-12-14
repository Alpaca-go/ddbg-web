import { resolveGlyphEffect } from "../dictionary/glyph-map";
import type { RoomTokenKind } from "./dungeon-layout";

/** 表 A 房间类型语义 key 到出征房间代币种类的唯一映射。 */
export const ROOM_TOKEN_KIND_BY_ICON_KEY: Readonly<Record<string, RoomTokenKind>> = {
  room_empty: "empty",
  room_dark: "dark",
  room_curio: "curio",
  room_trap: "trap",
  room_treasure: "treasure",
  room_lair: "lair",
  room_objective: "objective",
};

const ICON_TOKEN_GLOBAL = /\{icon:([a-f0-9]+)\}/g;

/** 经表 B → 表 A 将印刷哈希解析为房间代币种类；非房间类型返回 undefined。 */
export function roomTokenKindOfGlyph(glyph: string): RoomTokenKind | undefined {
  const resolved = resolveGlyphEffect(glyph);
  if (resolved.kind !== "semantic") return undefined;
  return ROOM_TOKEN_KIND_BY_ICON_KEY[resolved.effect.key];
}

/** 经表 B 判断印刷哈希是否为指定类别（或任意类别）的美术/排版忽略图样。 */
export function isQuestArtIgnoreGlyph(glyph: string, category?: string): boolean {
  const resolved = resolveGlyphEffect(glyph);
  if (resolved.kind !== "art_ignore") return false;
  return category === undefined || resolved.artCategory === category;
}

/** 判断单行是否包含经表 B 归类的任意房间类型图标。 */
export function lineHasRoomTokenIcon(line: string): boolean {
  for (const match of line.matchAll(ICON_TOKEN_GLOBAL)) {
    if (roomTokenKindOfGlyph(match[1]!)) return true;
  }
  return false;
}

/** 判断卡面行列表中是否存在「等级徽章图标 + 罗马数字」等级行。 */
export function hasQuestLevelLine(lines: readonly string[], numeral: "I" | "II" | "III"): boolean {
  const pattern = new RegExp(String.raw`\{icon:([a-f0-9]+)\}\s*${numeral}\b`);
  return lines.some((line) => {
    const match = line.match(pattern);
    return match !== null && isQuestArtIgnoreGlyph(match[1]!, "level_badge");
  });
}

/** 将行内所有 `{icon:<hash>}` 经表 B → 表 A 渲染为可读语义占位符（如 `{location}`、`{provisions}`）。 */
export function renderQuestSemanticText(line: string): string {
  return line.replace(ICON_TOKEN_GLOBAL, (_full, hash: string) => {
    const resolved = resolveGlyphEffect(hash);
    if (resolved.kind === "semantic") return `{${resolved.effect.key}}`;
    if (resolved.kind === "art_ignore") return `{${resolved.artCategory}}`;
    return `{unverified:${hash}}`;
  });
}

/**
 * 统一解析任务卡底栏房间分布行：
 * 每个房间类型图标按表 B → 表 A 归类为 `RoomTokenKind`，跳过紧随其后的灰色数量角标（`art_ignore:decor`），
 * 取到下一个非角标图标前的首个整数作为该类房间数量。
 */
export function parseQuestDistributionFooterLines(
  lines: readonly string[],
): { kind: RoomTokenKind; count: number }[] {
  const counts = new Map<RoomTokenKind, number>();
  for (const line of lines) {
    const matches = [...line.matchAll(ICON_TOKEN_GLOBAL)];
    for (let i = 0; i < matches.length; i += 1) {
      const current = matches[i]!;
      const kind = roomTokenKindOfGlyph(current[1]!);
      if (!kind) continue;
      let sliceEnd = line.length;
      for (let j = i + 1; j < matches.length; j += 1) {
        const next = matches[j]!;
        if (isQuestArtIgnoreGlyph(next[1]!, "decor")) continue;
        sliceEnd = next.index!;
        break;
      }
      const rawSlice = line
        .slice(current.index! + current[0].length, sliceEnd)
        .replace(ICON_TOKEN_GLOBAL, "");
      const numMatch = rawSlice.match(/(\d+)/);
      const count = numMatch ? Number(numMatch[1]) : 1;
      counts.set(kind, (counts.get(kind) ?? 0) + count);
    }
  }
  return [...counts.entries()].map(([kind, count]) => ({ kind, count }));
}
