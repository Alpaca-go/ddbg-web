import {
  assertCurioIconMatchesEffect,
  curioPrintedValueOfEffect,
  extractCurioEffectIcons,
  formatCurioSemanticRow,
} from "../../shared/curios/printed-row";
import {
  buildCurioEffectFromIcon,
  curioIconKeyOfEffect,
} from "../../shared/dictionary/icon-effects";
import type { RawFile } from "../../shared/extract/raw";
import {
  WEALD_CURIO_FRONT,
  WEALD_CURIO_BACK,
  wealdCurioFileSchema,
} from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

const stress = buildCurioEffectFromIcon("stress");
const negative = buildCurioEffectFromIcon("negative_quirk");
const positive = buildCurioEffectFromIcon("positive_quirk");
const blight = buildCurioEffectFromIcon("blight");
const bleed = buildCurioEffectFromIcon("bleed");
const disease = buildCurioEffectFromIcon("disease");
const trinket = buildCurioEffectFromIcon("draw_trinket");
const provision = buildCurioEffectFromIcon("roll_for_provisions");
const gold = (amount: 5 | 10) => buildCurioEffectFromIcon("gold", { amount });

/** 按印刷 FRONT p1–16 逐卡登记核准效果，图标按卡面位置自动提取并与表 A/表 B 核对。 */
const approvedRows: readonly (readonly CurioEffect[])[] = [
  [stress, negative, blight, gold(10)],
  [negative, bleed, blight, gold(5)],
  [stress, negative, blight, disease],
  [stress, negative, positive, trinket],
  [stress, negative, blight, gold(10)],
  [bleed, positive, gold(5), trinket],
  [stress, negative, blight, disease],
  [stress, blight, positive, trinket],
  [negative, blight, gold(5), trinket],
  [stress, negative, blight, gold(10)],
  [negative, blight, gold(5), positive],
  [stress, bleed, disease, gold(10)],
  [stress, negative, blight, provision],
  [stress, negative, disease, provision],
  [stress, negative, blight, provision],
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

/** 逐卡核准；校验来源、页码、位置图标与印刷数字，不依赖硬编码印刷哈希。 */
export function buildWealdCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Weald Curio raw");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const name = front.lines[0]?.text.replace(/\s*\{icon:[^}]+\}/g, "");
    const expected = approvedRows[page - 1];
    if (
      front.file !== WEALD_CURIO_FRONT ||
      card.faces.back?.file !== WEALD_CURIO_BACK ||
      card.faces.back.page !== page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      name !== names[page - 1] ||
      !expected
    )
      throw new Error(`Weald Curio 来源、身份或副本不符：${card.id}`);
    const icons = extractCurioEffectIcons(front);
    if (icons.length !== expected.length) {
      throw new Error(`Weald Curio 效果图标数量漂移：${card.id}`);
    }
    return {
      id: card.id,
      name,
      copies: 1,
      text: front.lines
        .filter((line) => line.bbox[1] >= 16 && line.bbox[1] < 42)
        .map((line) => line.text)
        .join(" "),
      source: { front: front.file, back: card.faces.back.file, page },
      rows: expected.map((effect, index) => {
        const iconId = icons[index]!.iconId;
        const printed = curioPrintedValueOfEffect(effect);
        assertCurioIconMatchesEffect(card.id, index, iconId, effect);
        if (
          (printed.match(/\+?\d+t?/g) ?? []).some(
            (number) => !front.spans.some((span) => span.t.trim() === number),
          )
        )
          throw new Error(`Weald Curio 图标或数字漂移：${card.id} / ${iconId}`);
        return {
          printed: formatCurioSemanticRow(printed, curioIconKeyOfEffect(effect)),
          effect,
          reason: null,
        };
      }),
    };
  });
  return wealdCurioFileSchema.parse({ schema: "ddbg-curio-v1", cards });
}
