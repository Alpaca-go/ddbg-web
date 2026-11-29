import type { RawCard } from "../../shared/card-normalization";
import type { IconLookup } from "../../shared/icons";

/** 在属性栏按语义和印刷位置核对已核准数值。 */
export function assertPrintedHeroAttributes(
  face: RawCard["faces"]["front"],
  lookup: IconLookup,
  attributes: { life: number; dodge: number; speed: number; rawId: string },
): void {
  const icons = face.icons.flatMap((placement) => {
    if (placement.decor) return [];
    const { key, naming } = lookup.resolve(placement.iconId);
    return naming === "confirmed" || naming === "confirmed_rulebook"
      ? [{ key, bbox: placement.bbox }]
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
    return placement.bbox;
  };
  const [, top, right, bottom] = checkNumber("life");
  checkNumber("dodge");
  const speed = icons.filter(({ key, bbox }) => {
    const y = (bbox[1] + bbox[3]) / 2;
    return key === "speed" && bbox[0] >= right && y >= top && y <= bottom;
  }).length;
  if (speed !== attributes.speed)
    throw new Error(`${attributes.rawId} 获批 Speed 与移动栏图标数量冲突`);
}
