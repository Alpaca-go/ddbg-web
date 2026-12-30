type CardSchema = { safeParse: (input: unknown) => { success: boolean } };

type ReplayCache = {
  checked: Map<CardSchema, WeakSet<object>>;
  copies: WeakMap<object, object>;
  indexes: Map<object, WeakMap<object, object>>;
};

// 仅限一次同步回放的只读卡面。持牌、牌堆守恒与命令结果不进缓存。
let replay: ReplayCache | undefined;

export function withReplayCardValidation<T>(run: () => T): T {
  const previous = replay;
  replay = { checked: new Map(), copies: new WeakMap(), indexes: new Map() };
  try {
    return run();
  } finally {
    replay = previous;
  }
}

/** 每个核验器按输入目录的对象身份建索引。外部调用和下一次回放仍会重新验证。 */
export function replayCatalog<T extends object, Index extends object>(
  build: (catalog: T) => Index | null,
) {
  return (catalog: T): Index | null => {
    if (!replay) return build(catalog);
    let byInput = replay.indexes.get(build);
    if (!byInput) {
      byInput = new WeakMap();
      replay.indexes.set(build, byInput);
    }
    const previous = byInput.get(catalog);
    if (previous) return previous as Index;
    const index = build(catalog);
    if (index) byInput.set(catalog, index);
    return index;
  };
}

export function validCard(schema: CardSchema, card: unknown): boolean {
  const checked = replay?.checked;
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

/** 相同的只读目录有多个等级或技能位。结果只在本次同步回放内复用。 */
export function replayLookup<T extends object, Key, Value>(read: (source: T, key: Key) => Value) {
  const index = replayCatalog<T, Map<Key, Value>>(() => new Map<Key, Value>());
  return (source: T, key: Key): Value => {
    if (!replay) return read(source, key);
    const entries = index(source)!;
    if (entries.has(key)) return entries.get(key)!;
    const result = read(source, key);
    entries.set(key, result);
    return result;
  };
}

/** 保留 schema 的解析和转换。外部输入即使不是对象，也交由同一 schema 判定。 */
export function replayRule<T extends object>(schema: { safeParse: (raw: unknown) => T }) {
  const parse = replayCatalog((raw: object) => schema.safeParse(raw));
  return (raw: unknown) => (raw && typeof raw === "object" ? parse(raw)! : schema.safeParse(raw));
}

/** 单次同步回放的静态卡面按对象身份复用隔离副本。临时变更了 Life 等字段的卡有自己的对象。 */
export function copyBattleCards<T extends object>(cards: readonly T[]): readonly T[] {
  const copies = replay?.copies;
  if (!copies) return structuredClone(cards);
  const existing = copies.get(cards);
  if (existing) return existing as readonly T[];
  const missing = cards.filter((card) => !copies.has(card));
  if (missing.length) {
    const cloned = structuredClone(missing);
    missing.forEach((card, i) => copies.set(card, cloned[i]!));
  }
  const result = cards.map((card) => copies.get(card) as T);
  copies.set(cards, result);
  return result;
}
