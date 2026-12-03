import { formatCurioPrintedRow } from "../../shared/curios/printed-row";
import type { RawFile } from "../../shared/extract/raw";
import type { IconDictionary } from "../../shared/dictionary/schema";
import { CURIO_FRONT, CURIO_BACK, curioFileSchema } from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

type RawFace = RawFile["cards"][number]["faces"]["front"];

const stress = { type: "stress", amount: 1 } as const;
const bleed = { type: "status", kind: "bleed", amount: 1, duration: 3 } as const;
const blight = { type: "status", kind: "blight", amount: 1, duration: 3 } as const;
const buff = { type: "status", kind: "buff", duration: 2 } as const;
const debuff = { type: "status", kind: "debuff", duration: 2 } as const;
const gold = (amount: 5 | 10) => ({ type: "gold", amount }) as const;
const negative = { type: "drawQuirk", polarity: "negative", count: 1 } as const;
const positive = { type: "drawQuirk", polarity: "positive", count: 1 } as const;
const disease = { type: "drawDisease", count: 1 } as const;
const trinket = { type: "drawTrinket", count: 1 } as const;
const provisions = { type: "rollProvision", count: 1 } as const;

/** 按核心盒正面页序和效果行顺序登记核准效果。 */
const approvedRows: readonly (readonly CurioEffect[])[] = [
  [stress, negative, debuff, gold(10)],
  [stress, negative, blight, buff],
  [stress, negative, disease, provisions],
  [stress, blight, debuff, gold(5)],
  [stress, negative, buff, trinket],
  [negative, bleed, positive],
  [bleed, trinket, positive, gold(5)],
  [negative, disease, gold(10), provisions],
  [stress, negative, bleed, gold(5)],
  [blight, gold(5), positive, provisions],
  [stress, negative, bleed, positive],
  [stress, negative, bleed, trinket],
  [stress, negative, blight, gold(5)],
  [stress, negative, blight, disease],
  [negative, bleed, gold(10), provisions],
  [blight, positive, gold(5), provisions],
  [stress, negative, bleed, disease],
  [stress, negative, bleed, trinket],
  [stress, negative, bleed, gold(10)],
  [stress, negative, gold(10), provisions],
  [stress, bleed, disease, gold(10)],
  [stress, negative, bleed, trinket],
  [stress, negative, bleed, disease],
  [stress, bleed, positive, trinket],
];

// 效果栏位于叙事下方。提取文本有时合并相邻行；以独立图样和数值框还原行序。
const effectAreaTop = 42;
const centerY = (bbox: RawFace["icons"][number]["bbox"]) => (bbox[1] + bbox[3]) / 2;

function extractEffectRows(face: RawFace, cardId: string, rowCount: number) {
  const rows = face.icons
    .filter((icon) => icon.bbox[1] >= effectAreaTop && !icon.decor && !icon.container)
    .sort((a, b) => a.bbox[1] - b.bbox[1])
    .map((icon) => ({ icon, texts: [] as RawFace["spans"] }));
  if (
    rows.length !== rowCount ||
    rows.some(({ icon }, index) => index > 0 && icon.bbox[1] === rows[index - 1]!.icon.bbox[1])
  )
    throw new Error(`${cardId} 效果图标的行数或位置漂移`);

  for (const span of face.spans.filter(({ bbox }) => bbox[1] >= effectAreaTop)) {
    const y = centerY(span.bbox);
    const candidates = rows
      .filter(({ icon }) => y >= icon.bbox[1] && y <= icon.bbox[3])
      .map((row) => ({ row, distance: Math.abs(y - centerY(row.icon.bbox)) }))
      .sort((a, b) => a.distance - b.distance);
    const nearest = candidates[0];
    if (!nearest || nearest.distance === candidates[1]?.distance)
      throw new Error(`${cardId} 印刷数字无法唯一关联到效果行`);
    nearest.row.texts.push(span);
  }
  return rows;
}

function printedEffect(effect: CurioEffect): { key: string; value: string } {
  switch (effect.type) {
    case "stress":
      return { key: effect.type, value: `+${effect.amount}` };
    case "gold":
      return { key: effect.type, value: String(effect.amount) };
    case "status":
      return {
        key: effect.kind,
        value:
          effect.amount === undefined
            ? `${effect.duration}t`
            : `${effect.amount} · ${effect.duration}t`,
      };
    case "drawQuirk":
      return { key: `draw_${effect.polarity}_quirk`, value: "" };
    case "drawDisease":
      return { key: "disease", value: "" };
    case "drawTrinket":
      return { key: "draw_trinket", value: "" };
    case "rollProvision":
      return { key: "roll_for_provisions", value: "" };
  }
}
export function buildCurios(raw: RawFile, dictionary: IconDictionary) {
  if (raw.category !== "curio" || raw.cards.length !== 24)
    throw new Error("需要完整核心盒 Curio raw");
  const lookup = new Map(dictionary.icons.map((i) => [i.iconId, i]));
  const cards = raw.cards.map((c) => {
    const f = c.faces.front;
    if (f.file !== CURIO_FRONT || c.faces.back?.file !== CURIO_BACK || c.copies !== 1)
      throw new Error("Curio 来源或份数不一致");
    const effects = approvedRows[f.page - 1];
    if (!effects) throw new Error("Curio 印刷页未核对");
    return {
      id: c.id,
      copies: c.copies,
      name: f.lines[0]!.text.replace(/\s*\{icon:[^}]+\}/g, ""),
      text: f.lines
        .filter((l) => l.bbox[1] >= 16 && l.bbox[1] < 42)
        .map((l) => l.text)
        .join(" ")
        .replaceAll("family��s", "family’s")
        .replaceAll("don��t", "don’t")
        .replace("spring- loaded", "spring-loaded"),
      source: { front: f.file, back: c.faces.back!.file, page: f.page },
      rows: extractEffectRows(f, c.id, effects.length).map(({ icon, texts }, index) => {
        const effect = effects[index]!;
        const { key, value } = printedEffect(effect);
        const printed = formatCurioPrintedRow(value, icon.iconId);
        const extracted = [
          { x: icon.bbox[0], text: `{icon:${icon.iconId}}` },
          ...texts.map((span) => ({ x: span.bbox[0], text: span.t.trim() })),
        ]
          .sort((a, b) => a.x - b.x)
          .map(({ text }) => text)
          .join(" ");
        if (extracted !== printed) throw new Error(`${c.id} 第 ${index + 1} 行印刷数字或位置漂移`);
        const known = lookup.get(icon.iconId);
        const reason =
          known && !known.key.startsWith("unknown_") && known.key !== key
            ? `图样语义与第 ${index + 1} 行不符（预期 ${key}，提取为 ${known.key}）`
            : null;
        return { iconId: icon.iconId, printed, effect: reason ? null : effect, reason };
      }),
    };
  });
  return curioFileSchema.parse({ schema: "ddbg-curio-v1", dictionaryVersion: "1.8", cards });
}
