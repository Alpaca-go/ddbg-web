import { resolveGlyph } from "../../shared/dictionary/glyph-map";
import type { IconLookup } from "../../shared/icons";

/** 只批准两张完整正面，按表 B 归类语义识别创伤与结果表箭头，不再硬编码旧词典序号。 */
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
      if (!icon.in_dictionary) throw new Error(`已核准图样在基础词典缺失：${iconId}`);
      return {
        ...icon,
        status: "confirmed",
        naming: "confirmed",
        key: wound ? "wound" : "result_table_arrow",
        kind: wound ? "damage_type" : "marker",
        meaning_en: wound ? "Wound" : "Result table pointer",
        meaning_zh: wound ? "伤口" : "结果表指向标记",
        value: null,
      };
    },
  };
}
