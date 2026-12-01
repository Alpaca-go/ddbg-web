/**
 * 比较规则对象时忽略对象键顺序、保留数组顺序。
 *
 * 核准表里的字面量与 Zod 解析后的对象经常只是键顺序不同（例如 `amount` 在 `duration`
 * 之前或之后），`JSON.stringify` 直接比较会把同一数据误判为漂移。规则字段本身仍要求
 * 深比较，不能放宽到只比较部分字段。
 */
export function sameJsonValue(actual: unknown, expected: unknown): boolean {
  return stableJson(actual) === stableJson(expected);
}

function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, entry) => {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      return Object.fromEntries(
        Object.keys(entry)
          .sort()
          .map((key) => [key, (entry as Record<string, unknown>)[key]]),
      );
    }
    return entry;
  });
}
