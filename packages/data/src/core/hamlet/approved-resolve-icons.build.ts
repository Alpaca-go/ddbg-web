import { resolveGlyph } from "../../shared/dictionary/glyph-map";
import type { IconLookup } from "../../shared/icons";

/** 只批准两张完整正面，按表 B 归类语义确认创伤与结果表引导箭头（后者作为排版引导标记在发布前过滤）。 */
export function approvedResolveLookup(cardId: string, base: IconLookup): IconLookup {
  return {
    resolve(iconId) {
      const icon = base.resolve(iconId);
      const mapped = resolveGlyph(iconId);
      const wound = cardId === "virtue_affliction:p008" && mapped?.target === "wound";
      const arrow =
        cardId === "virtue_affliction:p010" &&
        mapped?.target === "art_ignore" &&
        mapped.artCategory === "d10_result_guide_arrow";
      if (!wound && !arrow) return icon;
      if (wound) {
        return {
          iconId,
          key: "wound",
          naming: "confirmed",
          artIgnore: false,
        };
      }
      return {
        iconId,
        key: "d10_result_guide_arrow",
        naming: "confirmed",
        artIgnore: true,
      };
    },
  };
}
