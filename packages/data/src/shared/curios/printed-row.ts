import type { CurioEffect } from "./curio";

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

/** 用印刷顺序排布效果图标与数字。 */
export function formatCurioPrintedRow(printed: string, iconId: string): string {
  const token = `{icon:${iconId}}`;
  if (printed === "+1" || printed === "2t") return `${token} ${printed}`;
  if (printed === "1 · 3t") return `1 ${token} 3t`;
  return `${printed} ${token}`.trim();
}
