import {
  hasQuestLevelLine,
  isQuestArtIgnoreGlyph,
  lineHasRoomTokenIcon,
  parseQuestDistributionFooterLines,
  roomTokenKindOfGlyph,
} from "../../shared/quests/quest-footer-icons";
import { COVE_QUEST_FRONT } from "./quest-cards";

/** 自底栏行经表 B → 表 A 抽取已归类的房间代币数量；灰色角标自动跳过。 */
export function parseCoveQuestDistributionLines(lines: readonly string[]) {
  return parseQuestDistributionFooterLines(lines);
}

export function footerDistributionLines(lines: readonly string[]) {
  const end = lines.indexOf("XP");
  return end < 0 ? [] : lines.slice(end + 1).filter((l) => lineHasRoomTokenIcon(l));
}

export function distributionSource(page: number, distLines: readonly string[]) {
  const pending = new Set<string>();
  for (const line of distLines) {
    for (const match of line.matchAll(/\{icon:([a-f0-9]+)\}/g)) {
      const id = match[1]!;
      if (roomTokenKindOfGlyph(id) || isQuestArtIgnoreGlyph(id)) continue;
      pending.add(id);
    }
  }
  const pendingNote =
    pending.size === 0 ? "" : `; 待确认 hash: ${[...pending].sort().join(", ")}（未写入 counts）`;
  return `DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf p${page}; FRONT-only${pendingNote}`;
}

export function parseLevelOneTitle(lines: readonly string[]) {
  if (!hasQuestLevelLine(lines, "I")) throw new Error("缺少正面等级行或标题行");
  const titleLine = lines.find((l) => /^\d+(?:\s|$)/.test(l));
  if (!titleLine) throw new Error("缺少正面等级行或标题行");
  const m = titleLine.match(/^(\d+)\s*(.*)$/);
  if (!m) throw new Error("正面休息点或名称漂移");
  return { restPoints: Number(m[1]), name: m[2]!.trim() };
}

export function parseHigherQuestTitle(lines: readonly string[]) {
  const hasIi = hasQuestLevelLine(lines, "II");
  const hasIii = hasQuestLevelLine(lines, "III");
  if (!hasIi && !hasIii) throw new Error("缺少正面 II/III 等级行");
  const headerEnd = lines.indexOf("SPECIAL RULES");
  const header = headerEnd < 0 ? lines : lines.slice(0, headerEnd);
  const numericTitle = header.find((l) => /^\d+\s+\S/.test(l) && !/\bXp\b/i.test(l));
  if (numericTitle) {
    const m = numericTitle.match(/^(\d+)\s*(.*)$/);
    if (!m) throw new Error("正面休息点或名称漂移");
    return { restPoints: Number(m[1]), name: m[2]!.trim() };
  }
  const dashTitle = header.find((l) => /^-\s/.test(l));
  if (!dashTitle) throw new Error("缺少标题行（数字前缀或 `-` 标题）");
  const m = dashTitle.match(/^-\s*(.*)$/);
  if (!m) throw new Error("`-` 标题行解析失败");
  return { restPoints: null, name: m[1]!.trim() };
}

export function parseHigherQuestLevel(lines: readonly string[]): 2 | 3 {
  if (hasQuestLevelLine(lines, "III")) return 3;
  if (hasQuestLevelLine(lines, "II")) return 2;
  throw new Error("无法从正面判定 II/III");
}

export function assertCoveQuestRaw(raw: {
  category: string;
  cards: unknown[];
  sources: unknown[];
}) {
  if (raw.category !== "quest" || raw.cards.length !== 15)
    throw new Error("需要完整 Cove 任务 raw（15 张 FRONT）");
  const source = (raw.sources as { front: string; back: null }[]).find(
    (s) => s.front === COVE_QUEST_FRONT,
  );
  if (!source || source.back !== null)
    throw new Error("Cove 任务来源须为 FRONT-only（back: null）");
}
