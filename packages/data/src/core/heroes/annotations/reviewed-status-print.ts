import semantics from "../../../../dictionary/icon-semantics-v1.json";
import type { RawCard } from "../../../shared/card-normalization";
import { noteIcon, resolveText, type IconLookup } from "../../../shared/icons";
import type { NormalizedIcon } from "../../../shared/schema";
import type { StatusEffectEntry } from "./types";

export function resolveReviewedStatusPrint(
  id: string,
  lines: readonly string[],
  front: RawCard["faces"]["front"],
  lookup: IconLookup,
  reasons: Set<string>,
  reviews: readonly StatusEffectEntry[],
) {
  const placements = new Map<number, NormalizedIcon>();
  const effectLines = lines.map((line, lineIndex) => {
    const segments = resolveText(line, lookup, new Set());
    for (const review of reviews) {
      if (review.lineIndex !== lineIndex) continue;
      if (review.effectSegments.length !== review.effects.length) {
        throw new Error(`${id} 状态效果与核准位置数量不符（R-048）`);
      }
      review.effectSegments.forEach((segmentIndex, effectIndex) => {
        const segment = segments[segmentIndex];
        const kind = review.effects[effectIndex]!.kind;
        if (segment?.type !== "icon") {
          throw new Error(`${id} 核准状态图标位置漂移：${lineIndex}/${segmentIndex}（R-048）`);
        }
        const original = segment.icon;
        if (original.naming === "confirmed" || original.naming === "confirmed_rulebook") {
          if (original.key === kind) return;
          throw new Error(`${id} 核准状态与已识别图标冲突：${lineIndex}/${segmentIndex}（R-048）`);
        }
        const meaning = semantics.keys.find((entry) => entry.key === kind);
        if (original.naming !== "unverified" || !meaning) {
          throw new Error(`${id} 核准状态图标不符：${lineIndex}/${segmentIndex}（R-048）`);
        }
        // 指纹仅用于连接同一份提取中的效果段和正面图标清单。
        const matches = front.icons.flatMap((icon, index) =>
          !icon.decor && icon.iconId === segment.icon.iconId ? [index] : [],
        );
        const [position] = matches;
        if (position === undefined || matches.length !== 1 || placements.has(position)) {
          throw new Error(`${id} 无法唯一定位正面状态图标：${lineIndex}/${segmentIndex}（R-048）`);
        }
        const icon: NormalizedIcon = {
          iconId: original.iconId,
          in_dictionary: false,
          status: "confirmed",
          key: kind,
          kind: meaning.kind,
          meaning_en: meaning.nameEn,
          meaning_zh: meaning.nameZh,
          value: null,
          naming: "confirmed",
          approval: "card_position",
        };
        segments[segmentIndex] = { type: "icon", icon };
        placements.set(position, icon);
      });
    }
    for (const segment of segments) {
      if (segment.type === "icon") noteIcon(segment.icon, reasons);
    }
    return segments;
  });
  const frontIcons = front.icons.flatMap((placement, index) => {
    if (placement.decor) return [];
    const icon = placements.get(index) ?? lookup.resolve(placement.iconId);
    noteIcon(icon, reasons);
    return [icon];
  });
  return { effectLines, frontIcons };
}
