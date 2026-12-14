import type { RawFile } from "../extract/raw";
import { resolveGlyphEffect } from "../dictionary/glyph-map";
import { buildCurioEffectFromIcon, curioIconKeyOfEffect } from "../dictionary/icon-effects";
import type { CurioEffect } from "./curio";

type RawFace = RawFile["cards"][number]["faces"]["front"];

/** 生成 Curio 效果行对应的印刷数字文本。 */
export function curioPrintedValueOfEffect(effect: CurioEffect): string {
  switch (effect.type) {
    case "stress":
      return `+${effect.amount}`;
    case "gold":
      return String(effect.amount);
    case "status":
      return effect.amount === undefined
        ? `${effect.duration}t`
        : `${effect.amount} · ${effect.duration}t`;
    case "drawQuirk":
    case "drawDisease":
    case "drawTrinket":
    case "rollProvision":
      return "";
  }
}

/** 用印刷顺序排布效果图标（raw 哈希占位，仅供构建期核对原始提取）与数字。 */
export function formatCurioPrintedRow(printed: string, iconId: string): string {
  const token = `{icon:${iconId}}`;
  if (printed === "+1" || printed === "2t") return `${token} ${printed}`;
  if (printed === "1 · 3t") return `1 ${token} 3t`;
  return `${printed} ${token}`.trim();
}

/** 用印刷顺序排布发布层表 A 语义占位与数字。 */
export function formatCurioSemanticRow(printed: string, semanticKey: string): string {
  const token = `{${semanticKey}}`;
  if (printed === "+1" || printed === "2t") return `${token} ${printed}`;
  if (printed === "1 · 3t") return `1 ${token} 3t`;
  return `${printed} ${token}`.trim();
}

/** 按卡面效果区位置排序提取 Curio 效果行图标。 */
export function extractCurioEffectIcons(face: RawFace, yMin = 40) {
  return face.icons
    .filter((icon) => !icon.decor && !icon.container && icon.bbox[1] >= yMin)
    .sort((a, b) => a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0]);
}

/** 若该 Curio 图标已在表 B 归类，校验其表 A 语义与核准效果严格一致。 */
export function assertCurioIconMatchesEffect(
  cardId: string,
  rowIndex: number,
  iconId: string,
  effect: CurioEffect,
): void {
  const resolved = resolveGlyphEffect(iconId);
  if (resolved.kind !== "semantic") return;
  const expectedKey = curioIconKeyOfEffect(effect);
  if (resolved.effect.key !== expectedKey) {
    throw new Error(
      `${cardId} 第 ${rowIndex + 1} 行图标语义冲突：预期 ${expectedKey}，表 B 为 ${resolved.effect.key}`,
    );
  }
}

/** 直接由「表 B 哈希归类 → 表 A 效果解释表」结合印刷数字实例化 Curio 效果。 */
export function resolveCurioEffectFromGlyph(iconId: string, printed: string): CurioEffect | null {
  const resolved = resolveGlyphEffect(iconId);
  if (resolved.kind !== "semantic") return null;
  const key = resolved.effect.key;
  if (key === "gold") {
    if (printed !== "5" && printed !== "10") return null;
    return buildCurioEffectFromIcon("gold", { amount: printed === "5" ? 5 : 10 });
  }
  const spec = resolved.effect.effect;
  if (!spec || !("curioDefault" in spec) || !spec.curioDefault) return null;
  const effect = buildCurioEffectFromIcon(key);
  return curioPrintedValueOfEffect(effect) === printed ? effect : null;
}
