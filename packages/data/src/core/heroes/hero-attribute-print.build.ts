import { z } from "zod";
import semantics from "../../../dictionary/icon-semantics-v1.json";
import type { RawCard } from "../../shared/card-normalization";
import type { IconLookup } from "../../shared/icons";
import type { NormalizedIcon } from "../../shared/schema";

const attributeIconsSchema = z.array(
  z.strictObject({ index: z.int().nonnegative(), key: z.enum(["life", "dodge", "speed"]) }),
);

export type HeroAttributeApprovalRow = readonly [
  rawId: string,
  face: "front" | "back",
  name: string,
  level: number,
  life: number,
  dodge: number,
  speed: number,
  attributeIcons?: z.input<typeof attributeIconsSchema>,
];

/** 按本卡物理面中的图标顺序核准，指纹只用于连接同一面的转录行。 */
export function reviewedHeroAttributeLookup(
  face: RawCard["faces"]["front"],
  lookup: IconLookup,
  reviews: z.input<typeof attributeIconsSchema> | undefined,
): IconLookup {
  if (reviews === undefined) return lookup;
  const confirmed = new Map<string, NormalizedIcon>();
  const positions = new Set<number>();
  for (const { index, key } of attributeIconsSchema.parse(reviews)) {
    const placement = face.icons[index];
    if (!placement || placement.decor || positions.has(index))
      throw new Error(`${face.file} p${face.page} 属性图标核准位置无效：${index}（R-048）`);
    positions.add(index);
    const icon = lookup.resolve(placement.iconId);
    if (icon.in_dictionary || icon.naming !== "unverified") {
      if (icon.key === key && (icon.naming === "confirmed" || icon.naming === "confirmed_rulebook"))
        continue;
      throw new Error(`${face.file} p${face.page} 属性图标核准与现有词典冲突：${index}（R-048）`);
    }
    const matches = face.icons.filter((candidate) => candidate.iconId === icon.iconId);
    const references = face.lines.reduce(
      (count, line) => count + line.text.split(`{icon:${icon.iconId}}`).length - 1,
      0,
    );
    const meaning = semantics.keys.find((entry) => entry.key === key);
    if (matches.length !== 1 || references > 1 || !meaning)
      throw new Error(`${face.file} p${face.page} 无法唯一定位核准属性图标：${index}（R-048）`);
    confirmed.set(icon.iconId, {
      ...icon,
      status: "confirmed",
      naming: "confirmed",
      key,
      kind: meaning.kind,
      meaning_en: meaning.nameEn,
      meaning_zh: meaning.nameZh,
      approval: "card_position",
    });
  }
  return { resolve: (iconId) => confirmed.get(iconId) ?? lookup.resolve(iconId) };
}

/** 在属性栏按语义和印刷位置核对已核准数值。 */
export function assertPrintedHeroAttributes(
  face: RawCard["faces"]["front"],
  lookup: IconLookup,
  attributes: { life: number; dodge: number; speed: number; rawId: string },
): void {
  const icons = face.icons.flatMap((placement) => {
    if (placement.decor) return [];
    const { key, naming, approval } = lookup.resolve(placement.iconId);
    return naming === "confirmed" || naming === "confirmed_rulebook"
      ? [{ key, bbox: placement.bbox, approval }]
      : [];
  });
  const checkNumber = (key: "life" | "dodge") => {
    const [placement, duplicate] = icons.filter((icon) => icon.key === key);
    if (!placement || duplicate)
      throw new Error(`${attributes.rawId} 缺少唯一的已确认图标 ${key}（R-048）`);
    const [left, top, right, bottom] = placement.bbox;
    const values = face.spans.filter(({ t, bbox }) => {
      const x = (bbox[0] + bbox[2]) / 2;
      const y = (bbox[1] + bbox[3]) / 2;
      return /^\d+$/.test(t) && x >= left && x <= right && y >= top && y <= bottom;
    });
    if (values.length !== 1 || values[0]!.t !== String(attributes[key]))
      throw new Error(`${attributes.rawId} 获批 ${key} 与原始卡面数字冲突`);
    return placement;
  };
  const life = checkNumber("life");
  const dodge = checkNumber("dodge");
  const [left, top, right, bottom] = life.bbox;
  const dodgeY = (dodge.bbox[1] + dodge.bbox[3]) / 2;
  if (
    (life.approval === "card_position" || dodge.approval === "card_position") &&
    (dodge.bbox[2] > left || dodgeY < top || dodgeY > bottom)
  )
    throw new Error(`${attributes.rawId} 核准 Life 和 Dodge 不在同一属性栏（R-048）`);
  const isSpeedPosition = ({ bbox }: (typeof icons)[number]) => {
    const y = (bbox[1] + bbox[3]) / 2;
    return bbox[0] >= right && y >= top && y <= bottom;
  };
  const speed = icons.filter(({ key }) => key === "speed");
  if (
    speed.filter(isSpeedPosition).length !== attributes.speed ||
    speed.some((icon) => icon.approval === "card_position" && !isSpeedPosition(icon))
  )
    throw new Error(`${attributes.rawId} 获批 Speed 与移动栏图标数量冲突`);
}

/** R-048：只在该面的左侧抗性栏查找已核准的抗性。 */
export function assertPrintedHeroResistance(
  face: RawCard["faces"]["front"],
  lookup: IconLookup,
  kind: string,
): void {
  const label = face.spans.find(({ t }) => t === "Resistances        Immunities");
  const hamlet = face.spans.find(({ t }) => t === "Hamlet Skill:");
  if (label && hamlet) {
    const [left, , right, bottom] = label.bbox;
    const split = (left + right) / 2;
    const matches = face.icons.filter(({ iconId, bbox, decor }) => {
      const [x, y] = [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];
      if (decor || x < left || x >= split || y <= bottom || y >= hamlet.bbox[1]) return false;
      const { key, naming } = lookup.resolve(iconId);
      return key === kind && (naming === "confirmed" || naming === "confirmed_rulebook");
    });
    if (
      matches.length === 1 &&
      face.lines.some(({ text }) => text.includes(`{icon:${matches[0]!.iconId}}`))
    )
      return;
  }
  throw new Error(`${face.file} p${face.page} 条件防御图标漂移（R-048）`);
}

/** R-104 至 R-107：标题中线的窄竖条只分隔抗性栏与免疫栏。 */
export function heroDefenceSeparator(face: RawCard["faces"]["front"]) {
  const labels = face.spans.filter(({ t }) => t === "Resistances        Immunities");
  if (labels.length !== 1) return undefined;
  const [left, top, right, bottom] = labels[0]!.bbox;
  const [separator, duplicate] = face.icons.filter(({ bbox }) => {
    const [x0, y0, x1, y1] = bbox;
    const width = x1 - x0;
    return (
      width > 0 &&
      width <= (right - left) * 0.05 &&
      Math.abs((x0 + x1 - left - right) / 2) <= width &&
      y0 <= top &&
      y1 >= bottom
    );
  });
  return duplicate ? undefined : separator;
}
