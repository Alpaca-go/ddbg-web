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
  WARRENS_CURIO_BACK,
  WARRENS_CURIO_FRONT,
  warrensCurioFileSchema,
} from "../../shared/curios/curio";
import type { CurioEffect } from "../../shared/curios/curio";

const stress = buildCurioEffectFromIcon("stress");
const negative = buildCurioEffectFromIcon("negative_quirk");
const positive = buildCurioEffectFromIcon("positive_quirk");
const blight = buildCurioEffectFromIcon("blight");
const bleed = buildCurioEffectFromIcon("bleed");
const debuff = buildCurioEffectFromIcon("debuff");
const disease = buildCurioEffectFromIcon("disease");
const trinket = buildCurioEffectFromIcon("draw_trinket");
const provision = buildCurioEffectFromIcon("roll_for_provisions");
const gold = (amount: 5 | 10) => buildCurioEffectFromIcon("gold", { amount });

/** Warrens Curio p1–16 逐卡四行核准效果；图标按位置提取并与表 A/表 B 校验。 */
const approvedRows: readonly (readonly CurioEffect[])[] = [
  [stress, negative, positive, gold(5)],
  [stress, negative, debuff, gold(10)],
  [blight, gold(5), positive, provision],
  [stress, bleed, disease, provision],
  [stress, bleed, gold(5), trinket],
  [stress, blight, disease, gold(10)],
  [stress, disease, gold(5), trinket],
  [negative, blight, disease, gold(10)],
  [stress, disease, debuff, positive],
  [stress, negative, blight, disease],
  [stress, bleed, disease, provision],
  [stress, blight, debuff, positive],
  [negative, bleed, blight, provision],
  [stress, negative, blight, trinket],
  [negative, blight, disease, gold(10)],
  [stress, negative, debuff, trinket],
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

export function buildWarrensCurios(raw: RawFile) {
  if (raw.category !== "curio" || raw.cards.length !== 16 || raw.n_copies_total !== 16)
    throw new Error("需要完整 Warrens Curio raw（16 面）");
  const cards = raw.cards.map((card) => {
    const front = card.faces.front;
    const page = front.page;
    const icons = extractCurioEffectIcons(front);
    const name = NAMES[page - 1]!;
    const titleText = front.lines.map((line) => line.text.replace(/\{icon:[^}]+\}/g, "")).join(" ");
    const back = card.faces.back;
    const expected = approvedRows[page - 1];
    if (
      front.file !== WARRENS_CURIO_FRONT ||
      back?.file !== WARRENS_CURIO_BACK ||
      back.page !== front.page ||
      card.source_set !== "extension" ||
      card.copies !== 1 ||
      JSON.stringify(card.pages) !== `[${page}]` ||
      !titleText.includes(name.split(" ")[0]!) ||
      !expected
    )
      throw new Error(`Warrens Curio 来源或身份不符：${card.id}`);
    if (icons.length !== expected.length)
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
      rows: expected.map((effect, index) => {
        const iconId = icons[index]!.iconId;
        const printed = curioPrintedValueOfEffect(effect);
        assertCurioIconMatchesEffect(card.id, index, iconId, effect);
        if (
          (printed.match(/\+?\d+t?/g) ?? []).some(
            (number) => !front.spans.some((span) => span.t.trim() === number),
          )
        )
          throw new Error(`Warrens Curio 图标或数字漂移：${card.id} / ${iconId}`);
        return {
          printed: formatCurioSemanticRow(printed, curioIconKeyOfEffect(effect)),
          effect,
          reason: null,
        };
      }),
    };
  });
  return warrensCurioFileSchema.parse({ schema: "ddbg-curio-v1", cards });
}
