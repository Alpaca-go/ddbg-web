import type { CurioCard } from "../../../../data/src/shared/curios/curio";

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

export function upgradeLegacyCoveCurioRows(
  old: unknown,
  current: unknown,
  equal: (old: unknown, current: unknown) => boolean,
): unknown {
  if (!Array.isArray(old) || !Array.isArray(current) || old.length !== current.length) return old;
  return old.map((value, index) => {
    const entry: unknown = current[index];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return value;
    const card = entry as Partial<CurioCard>;
    if (
      typeof card.id !== "string" ||
      !card.id.startsWith("curio:cove:") ||
      !Array.isArray(card.rows)
    )
      return value;
    return equal(value, legacyCoveCurioCard(card as CurioCard)) ? entry : value;
  });
}
