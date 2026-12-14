import {
  extractCurioEffectIcons,
  formatCurioSemanticRow,
  resolveCurioEffectFromGlyph,
} from "../../shared/curios/printed-row";
import { curioIconKeyOfEffect } from "../../shared/dictionary/icon-effects";
import type { RawFile } from "../../shared/extract/raw";
import { COVE_CURIO_FRONT, COVE_CURIO_BACK, coveCurioFileSchema } from "../../shared/curios/curio";

const pending = "Cove Curio 效果图标待核对";

/** 按印刷 FRONT p1–16 登记每行印刷数值；效果直接由「表 B 哈希归类 → 表 A 效果解释表」动态实例化。 */
const printedValuesByPage: readonly (readonly string[])[] = [
  ["+1", "1 · 3t", "2t", "10"],
  ["", "1 · 3t", "5", ""],
  ["+1", "", "2t", "10"],
  ["+1", "", "", "1 · 3t"],
  ["+1", "1 · 3t", "2t", ""],
  ["", "1 · 3t", "5", ""],
  ["", "1 · 3t", "2t", ""],
  ["1 · 3t", "", "2t", ""],
  ["+1", "", "2t", "10"],
  ["+1", "", "", "2t"],
  ["+1", "", "1 · 3t", ""],
  ["", "1 · 3t", "", ""],
  ["1 · 3t", "5", "", ""],
  ["", "1 · 3t", "10", ""],
  ["+1", "", "2t", ""],
  ["", "1 · 3t", "5", ""],
];

const names = [
  "Barnacle Crusted Chest",
  "Barnacle Crusted Chest",
  "Bas Relief",
  "Bas Relief",
  "Brackish Tide Pool",
  "Brackish Tide Pool",
  "Eerie Coral",
  "Eerie Coral",
  "Fish Idol",
  "Fish Idol",
  "Fish Carcass",
  "Fish Carcass",
  "Giant Oyster",
  "Giant Oyster",
  "Ship’s Figurehead",
  "Ship’s Figurehead",
] as const;

/** 逐卡核对来源与印刷数字；每行直接由表 B → 表 A 解释效果，未知或未匹配行保留停点。 */
export function buildCoveCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Cove Curio raw");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const icons = extractCurioEffectIcons(front);
    const name = names[page - 1]!;
    const titleText = front.lines.map((line) => line.text.replace(/\{icon:[^}]+\}/g, "")).join(" ");
    const expectedValues = printedValuesByPage[page - 1];
    if (
      front.file !== COVE_CURIO_FRONT ||
      card.faces.back?.file !== COVE_CURIO_BACK ||
      card.faces.back.page !== page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      !titleText.includes(name) ||
      !expectedValues
    )
      throw new Error(`Cove Curio 来源、身份或副本不符：${card.id}`);
    if (icons.length !== expectedValues.length)
      throw new Error(`Cove Curio 效果图标顺序漂移：${card.id}`);
    return {
      id: card.id,
      name,
      copies: 1 as const,
      text: front.lines
        .filter((line) => line.bbox[1] >= 16 && line.bbox[1] < 42)
        .map((line) => line.text.replace(/\{icon:[^}]+\}/g, ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
      source: { front: front.file, back: card.faces.back!.file, page },
      rows: expectedValues.map((printed, index) => {
        const iconId = icons[index]!.iconId;
        if (printed === "+1" && !front.spans.some((span) => span.t.trim() === "+1"))
          throw new Error(`Cove Curio 印刷数字漂移：${card.id} / ${iconId}`);
        if (printed === "1 · 3t") {
          const hasOne = front.spans.some((span) => span.t.trim() === "1");
          const hasT = front.spans.some((span) => /3t/.test(span.t));
          if (!hasOne || !hasT) throw new Error(`Cove Curio 印刷数字漂移：${card.id} / ${iconId}`);
        }
        if (
          (printed === "5" || printed === "10") &&
          !front.spans.some((span) => span.t.trim() === printed)
        )
          throw new Error(`Cove Curio 印刷数字漂移：${card.id} / ${iconId}`);
        const resolved = resolveCurioEffectFromGlyph(iconId, printed);
        return {
          printed: formatCurioSemanticRow(
            printed,
            resolved ? curioIconKeyOfEffect(resolved) : "unverified_icon",
          ),
          effect: resolved,
          reason: resolved ? null : pending,
        };
      }),
    };
  });
  return coveCurioFileSchema.parse({ schema: "ddbg-curio-v1", cards });
}
