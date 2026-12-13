type CardSchema = { safeParse: (input: unknown) => { success: boolean } };

// 回放同步执行，命令只读卡面。每次回放独立记录已通过校验的卡对象，
// 不缓存持牌、牌堆守恒或命令结果，也不把校验结论带到下一次读档。
let checked: Map<CardSchema, WeakSet<object>> | undefined;

export function withReplayCardValidation<T>(run: () => T): T {
  const previous = checked;
  checked = new Map();
  try {
    return run();
  } finally {
    checked = previous;
  }
}

export function validCard(schema: CardSchema, card: unknown): boolean {
  if (!checked || !card || typeof card !== "object") return schema.safeParse(card).success;
  let cards = checked.get(schema);
  if (!cards) {
    cards = new WeakSet();
    checked.set(schema, cards);
  }
  if (cards.has(card)) return true;
  if (!schema.safeParse(card).success) return false;
  cards.add(card);
  return true;
}
