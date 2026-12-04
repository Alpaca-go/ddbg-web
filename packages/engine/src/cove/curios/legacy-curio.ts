import type { CurioCard } from "../../../../data/src/core/curios/curio";

/** 首批 Cove 目录只核准了压力及补给骰，用于重放已录入日志的旧结算停点。 */
export function legacyCoveCurioCard(card: CurioCard): CurioCard {
  return {
    ...card,
    rows: card.rows.map((row) =>
      row.effect?.type === "stress" || row.effect?.type === "rollProvision"
        ? row
        : { ...row, effect: null, reason: "Q-186：Cove Curio 效果图标待核对" },
    ),
  };
}
