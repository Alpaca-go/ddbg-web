import { printIcon, printSourceIcon } from "../../shared/print-icons";
import { curioPrintedValueOfEffect, formatCurioPrintedRow } from "../../shared/curios/printed-row";
import { buildCurioEffectFromIcon } from "../../shared/dictionary/icon-effects";
import type { RawFile } from "../../shared/extract/raw";
import {
  WARRENS_CURIO_BACK,
  WARRENS_CURIO_FRONT,
  warrensCurioFileSchema,
} from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

type Row = readonly [iconId: string, printed: string, effect: CurioEffect];
const curioRow = (iconId: string, effect: CurioEffect): Row => [
  iconId,
  curioPrintedValueOfEffect(effect),
  effect,
];
const stress: Row = curioRow(printIcon("stress", 129), buildCurioEffectFromIcon("stress"));
const negative = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("draw_negative_quirk"));
const positive = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("draw_positive_quirk"));
const blight = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("blight"));
const bleed = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("bleed"));
const debuff = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("debuff"));
const disease = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("disease"));
const trinket = (id: string): Row => curioRow(id, buildCurioEffectFromIcon("draw_trinket"));
const provision = (id: string): Row =>
  curioRow(id, buildCurioEffectFromIcon("roll_for_provisions"));
const gold = (amount: 5 | 10, id: string): Row =>
  curioRow(id, buildCurioEffectFromIcon("gold", { amount }));

/** Warrens Curio p1–16 逐卡四行；Kyries 续审稿 2026-12-09 按裁定。 */
const rowsByPage: readonly (readonly Row[])[] = [
  [
    stress,
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p001:front:3")),
    positive(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p001:front:4")),
    gold(5, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p001:front:6")),
  ],
  [
    stress,
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p002:front:3")),
    debuff(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p002:front:4")),
    gold(10, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p002:front:6")),
  ],
  [
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p003:front:2")),
    gold(5, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p003:front:4")),
    positive(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p003:front:5")),
    provision(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p003:front:6")),
  ],
  [
    stress,
    bleed(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p004:front:3")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p004:front:4")),
    provision(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p004:front:5")),
  ],
  [
    stress,
    bleed(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p005:front:3")),
    gold(5, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p005:front:5")),
    trinket(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p005:front:6")),
  ],
  [
    stress,
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p006:front:3")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p006:front:4")),
    gold(10, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p006:front:6")),
  ],
  [
    stress,
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p007:front:3")),
    gold(5, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p007:front:5")),
    trinket(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p007:front:6")),
  ],
  [
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p008:front:2")),
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p008:front:3")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p008:front:4")),
    gold(10, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p008:front:6")),
  ],
  [
    stress,
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p009:front:3")),
    debuff(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p009:front:4")),
    positive(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p009:front:5")),
  ],
  [
    stress,
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p010:front:3")),
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p010:front:4")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p010:front:5")),
  ],
  [
    stress,
    bleed(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p011:front:3")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p011:front:4")),
    provision(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p011:front:5")),
  ],
  [
    stress,
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p012:front:3")),
    debuff(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p012:front:4")),
    positive(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p012:front:5")),
  ],
  [
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p013:front:2")),
    bleed(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p013:front:3")),
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p013:front:4")),
    provision(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p013:front:5")),
  ],
  [
    stress,
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p014:front:3")),
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p014:front:4")),
    trinket(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p014:front:5")),
  ],
  [
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p015:front:2")),
    blight(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p015:front:3")),
    disease(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p015:front:4")),
    gold(10, printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p015:front:6")),
  ],
  [
    stress,
    negative(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p016:front:3")),
    debuff(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p016:front:4")),
    trinket(printSourceIcon("extension/warrens/raw/curio.json:curio:warrens:p016:front:5")),
  ],
];

const NAMES = [
  "Bone Altar",
  "Bone Altar",
  "Dinner Cart",
  "Dinner Cart",
  "Makeshift Dining Table",
  "Makeshift Dining Table",
  "Moonshine Barrel",
  "Moonshine Barrel",
  "Occult Scrawlings",
  "Pile of Bones",
  "Pile of Bones",
  "Pile of Scrolls",
  "Rack of Blades",
  "Rack of Blades",
  "Sacrificial Stone",
  "Sacrificial Stone",
] as const;

const EFFECT_Y_MIN = 40;

function effectIcons(rawCard: RawFile["cards"][number]) {
  return rawCard.faces.front.icons
    .filter((icon) => !icon.decor && icon.bbox[1] >= EFFECT_Y_MIN)
    .sort((a, b) => a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0]);
}

export function buildWarrensCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Warrens Curio raw（16 面）");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const icons = effectIcons(card);
    const name = NAMES[page - 1]!;
    const titleText = front.lines.map((line) => line.text.replace(/\{icon:[^}]+\}/g, "")).join(" ");
    const back = card.faces.back;
    if (
      front.file !== WARRENS_CURIO_FRONT ||
      back?.file !== WARRENS_CURIO_BACK ||
      back.page !== front.page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      !titleText.includes(name.split(" ")[0]!) ||
      !rowsByPage[page - 1]
    )
      throw new Error(`Warrens Curio 来源或身份不符：${card.id}`);
    const expected = rowsByPage[page - 1]!;
    if (
      icons.length !== expected.length ||
      icons.some((icon, index) => icon.iconId !== expected[index]![0])
    )
      throw new Error(`Warrens Curio 效果图标顺序漂移：${card.id}`);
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
      source: { front: WARRENS_CURIO_FRONT, back: WARRENS_CURIO_BACK, page },
      rows: expected.map(([iconId, printed, effect]) => {
        if (
          !front.icons.some((icon) => icon.iconId === iconId) ||
          (printed.match(/\+?\d+t?/g) ?? []).some(
            (number) => !front.spans.some((span) => span.t.trim() === number),
          )
        )
          throw new Error(`Warrens Curio 图标或数字漂移：${card.id} / ${iconId}`);
        return {
          iconId,
          printed: formatCurioPrintedRow(printed, iconId),
          effect,
          reason: null,
        };
      }),
    };
  });
  return warrensCurioFileSchema.parse({ schema: "ddbg-curio-v1", dictionaryVersion: "1.8", cards });
}
