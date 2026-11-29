type PrintedStatus = { kind: string; amount?: number | undefined; duration: number };

export function formatPrintedStatus({ kind, amount, duration }: PrintedStatus): string {
  return [amount, `{${kind}}`, `${duration}t`].filter((part) => part !== undefined).join(" ");
}

/** 印刷核对及修正的占位符引用同一张卡的核准状态参数。 */
export function fillStatusPrint(
  template: string,
  effects: readonly PrintedStatus[],
  id: string,
): string {
  return template.replace(
    /\{(effect|amount|duration)(\d+)\}/g,
    (_, field: string, index: string) => {
      const effect = effects[Number(index)];
      const value =
        field === "effect" && effect
          ? formatPrintedStatus(effect)
          : field === "amount"
            ? effect?.amount
            : effect?.duration;
      if (value === undefined) throw new Error(`状态印刷参数引用无效：${id}/${field}${index}`);
      return String(value);
    },
  );
}
