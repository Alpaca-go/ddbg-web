import { hasPrintIconMeaning, printIcon, printSourceIcon } from "../../shared/print-icons";
import { formatCurioPrintedRow } from "../../shared/curios/printed-row";
import { buildCurioEffectFromIcon } from "../../shared/dictionary/icon-effects";
import type { RawFile } from "../../shared/extract/raw";
import { COVE_CURIO_FRONT, COVE_CURIO_BACK, coveCurioFileSchema } from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

type Row = readonly [
  iconId: string,
  printed: string,
  effect: CurioEffect | null,
  reason: string | null,
];
const pending = "Cove Curio 效果图标待核对";
const stress: CurioEffect = buildCurioEffectFromIcon("stress");
const provision: CurioEffect = buildCurioEffectFromIcon("roll_for_provisions");
const EFFECT_Y_MIN = 40;

/** 按印刷 FRONT p1–16 登记；后续核准的效果由下方构建器按本行图标与数值生成。 */
const rowsByPage: readonly (readonly Row[])[] = [
  [
    [printIcon("stress", 129), "+1", stress, null],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "10", null, pending],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:2"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:5"), "5", null, pending],
    [printIcon("roll_for_provisions", 296), "", provision, null],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p003:front:3"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "10", null, pending],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:4"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:5"),
      "1 · 3t",
      null,
      pending,
    ],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p005:front:5"), "", null, pending],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:2"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p002:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "5", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p006:front:6"), "", null, pending],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p005:front:5"), "", null, pending],
  ],
  [
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:4"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p005:front:5"), "", null, pending],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p003:front:3"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "10", null, pending],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:4"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p010:front:6"), "2t", null, pending],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p011:front:3"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p011:front:4"),
      "1 · 3t",
      null,
      pending,
    ],
    [printIcon("roll_for_provisions", 296), "", provision, null],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:4"), "", null, pending],
    [printIcon("roll_for_provisions", 296), "", provision, null],
  ],
  [
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "5", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p013:front:5"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p006:front:6"), "", null, pending],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "10", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p006:front:6"), "", null, pending],
  ],
  [
    [printIcon("stress", 129), "+1", stress, null],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p003:front:3"), "", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:4"), "2t", null, pending],
    [printIcon("roll_for_provisions", 296), "", provision, null],
  ],
  [
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p004:front:3"), "", null, pending],
    [
      printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:3"),
      "1 · 3t",
      null,
      pending,
    ],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p001:front:6"), "5", null, pending],
    [printSourceIcon("extension/cove/raw/curio.json:curio:cove:p006:front:6"), "", null, pending],
  ],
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

function effectIcons(rawCard: RawFile["cards"][number]) {
  return rawCard.faces.front.icons
    .filter((icon) => !icon.decor && icon.bbox[1] >= EFFECT_Y_MIN)
    .sort((a, b) => a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0]);
}

function confirmedEffect(iconId: string, printed: string): CurioEffect | null {
  for (const kind of ["bleed", "blight"] as const) {
    if (hasPrintIconMeaning(iconId, kind) && printed === "1 · 3t")
      return buildCurioEffectFromIcon(kind);
  }
  if (hasPrintIconMeaning(iconId, "debuff") && printed === "2t")
    return buildCurioEffectFromIcon("debuff");
  if (hasPrintIconMeaning(iconId, "gold") && (printed === "5" || printed === "10"))
    return buildCurioEffectFromIcon("gold", { amount: printed === "5" ? 5 : 10 });
  if (printed !== "") return null;
  for (const [legacyKey, semanticKey] of [
    ["disease", "disease"],
    ["draw_trinket", "draw_trinket"],
    ["draw_negative_quirk", "negative_quirk"],
    ["draw_positive_quirk", "positive_quirk"],
  ] as const) {
    if (hasPrintIconMeaning(iconId, legacyKey)) return buildCurioEffectFromIcon(semanticKey);
  }
  return null;
}

/** 逐卡核对来源与印刷数字；未知效果行保留停点，不扩充全局词典。 */
export function buildCoveCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Cove Curio raw");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const icons = effectIcons(card);
    const name = names[page - 1]!;
    const titleText = front.lines.map((line) => line.text.replace(/\{icon:[^}]+\}/g, "")).join(" ");
    if (
      front.file !== COVE_CURIO_FRONT ||
      card.faces.back?.file !== COVE_CURIO_BACK ||
      card.faces.back.page !== page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      !titleText.includes(name) ||
      !rowsByPage[page - 1]
    )
      throw new Error(`Cove Curio 来源、身份或副本不符：${card.id}`);
    const expected = rowsByPage[page - 1]!;
    if (
      icons.length !== expected.length ||
      icons.some((icon, index) => icon.iconId !== expected[index]![0])
    )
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
      rows: expected.map(([iconId, printed, effect, reason]) => {
        if (!front.icons.some((icon) => icon.iconId === iconId))
          throw new Error(`Cove Curio 缺少图标：${card.id} / ${iconId}`);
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
        const resolved = effect ?? confirmedEffect(iconId, printed);
        return {
          iconId,
          printed: formatCurioPrintedRow(printed, iconId),
          effect: resolved,
          reason: resolved ? null : reason,
        };
      }),
    };
  });
  return coveCurioFileSchema.parse({ schema: "ddbg-curio-v1", dictionaryVersion: "1.8", cards });
}
