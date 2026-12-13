import { printIcon, printSourceIcon } from "../../shared/print-icons";
import { curioPrintedValueOfEffect, formatCurioPrintedRow } from "../../shared/curios/printed-row";
import { buildCurioEffectFromIcon } from "../../shared/dictionary/icon-effects";
import type { RawFile } from "../../shared/extract/raw";
import {
  WEALD_CURIO_FRONT,
  WEALD_CURIO_BACK,
  wealdCurioFileSchema,
} from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

type Row = readonly [iconId: string, printed: string, effect: CurioEffect];
const curioRow = (iconId: string, effect: CurioEffect): Row => [
  iconId,
  curioPrintedValueOfEffect(effect),
  effect,
];
const stress: Row = curioRow(printIcon("stress", 129), buildCurioEffectFromIcon("stress"));
const negative = (
  id = printSourceIcon("extension/weald/raw/curio.json:curio:weald:p001:front:3"),
): Row => curioRow(id, buildCurioEffectFromIcon("draw_negative_quirk"));
const positive = (
  id = printSourceIcon("extension/weald/raw/curio.json:curio:weald:p004:front:4"),
): Row => curioRow(id, buildCurioEffectFromIcon("draw_positive_quirk"));
const blight: Row = curioRow(printIcon("blight", 294), buildCurioEffectFromIcon("blight"));
const bleed: Row = curioRow(
  printSourceIcon("extension/weald/raw/curio.json:curio:weald:p002:front:3"),
  buildCurioEffectFromIcon("bleed"),
);
const disease: Row = curioRow(
  printSourceIcon("extension/weald/raw/curio.json:curio:weald:p003:front:5"),
  buildCurioEffectFromIcon("disease"),
);
const trinket: Row = curioRow(
  printIcon("draw_trinket", 331),
  buildCurioEffectFromIcon("draw_trinket"),
);
const provision: Row = curioRow(
  printIcon("roll_for_provisions", 296),
  buildCurioEffectFromIcon("roll_for_provisions"),
);
const gold = (amount: 5 | 10, id: string): Row =>
  curioRow(id, buildCurioEffectFromIcon("gold", { amount }));
// 仅批准当前版 p1–16 的逐卡四行，不扩大全局图标词典。
const rows: readonly (readonly Row[])[] = [
  [
    stress,
    negative(),
    blight,
    gold(10, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p001:front:6")),
  ],
  [
    negative(printSourceIcon("extension/weald/raw/curio.json:curio:weald:p002:front:2")),
    bleed,
    blight,
    gold(5, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p001:front:6")),
  ],
  [stress, negative(), blight, disease],
  [
    stress,
    negative(printSourceIcon("extension/weald/raw/curio.json:curio:weald:p004:front:3")),
    positive(),
    trinket,
  ],
  [
    stress,
    negative(),
    blight,
    gold(10, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p005:front:6")),
  ],
  [
    bleed,
    positive(printSourceIcon("extension/weald/raw/curio.json:curio:weald:p006:front:3")),
    gold(5, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p005:front:6")),
    trinket,
  ],
  [stress, negative(), blight, disease],
  [stress, blight, positive(), trinket],
  [
    negative(),
    blight,
    gold(5, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p005:front:6")),
    trinket,
  ],
  [
    stress,
    negative(),
    blight,
    gold(10, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p001:front:6")),
  ],
  [
    negative(),
    blight,
    gold(5, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p005:front:6")),
    positive(printSourceIcon("extension/weald/raw/curio.json:curio:weald:p011:front:6")),
  ],
  [
    stress,
    bleed,
    disease,
    gold(10, printSourceIcon("extension/weald/raw/curio.json:curio:weald:p001:front:6")),
  ],
  [stress, negative(), blight, provision],
  [
    stress,
    negative(printSourceIcon("extension/weald/raw/curio.json:curio:weald:p002:front:2")),
    disease,
    provision,
  ],
  [stress, negative(), blight, provision],
  [stress, bleed, blight, provision],
];
const names = [
  "Ancient Coffin",
  "Ancient Coffin",
  "Beast Carcass",
  "Eerie Spiderweb",
  "Left Luggage",
  "Left Luggage",
  "Mummified Remains",
  "Old Tree",
  "Old Tree",
  "Pristine Fountain",
  "Pristine Fountain",
  "Shallow Grave",
  "Shallow Grave",
  "Traveler’s Tent",
  "Troubling Effigy",
  "Troubling Effigy",
];

/** 逐卡核准；校验来源、页码、图标和数字，不读取私有 PDF。 */
export function buildWealdCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Weald Curio raw");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const name = front.lines[0]?.text.replace(/\s*\{icon:[^}]+\}/g, "");
    if (
      front.file !== WEALD_CURIO_FRONT ||
      card.faces.back?.file !== WEALD_CURIO_BACK ||
      card.faces.back.page !== page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      name !== names[page - 1] ||
      !rows[page - 1]
    )
      throw new Error(`Weald Curio 来源、身份或副本不符：${card.id}`);
    return {
      id: card.id,
      name,
      copies: 1,
      text: front.lines
        .filter((line) => line.bbox[1] >= 16 && line.bbox[1] < 42)
        .map((line) => line.text)
        .join(" "),
      source: { front: front.file, back: card.faces.back.file, page },
      rows: rows[page - 1]!.map(([iconId, printed, effect]) => {
        if (
          !front.icons.some((icon) => icon.iconId === iconId) ||
          (printed.match(/\+?\d+t?/g) ?? []).some(
            (number) => !front.spans.some((span) => span.t.trim() === number),
          )
        )
          throw new Error(`Weald Curio 图标或数字漂移：${card.id} / ${iconId}`);
        return {
          iconId,
          printed: formatCurioPrintedRow(printed, iconId),
          effect,
          reason: null,
        };
      }),
    };
  });
  return wealdCurioFileSchema.parse({ schema: "ddbg-curio-v1", dictionaryVersion: "1.8", cards });
}
