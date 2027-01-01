/** 模拟同一份 JSON 由不同生产者写出，只改变各层对象的键顺序。 */
export function reverseJsonKeys<T>(value: T): T {
  return JSON.parse(JSON.stringify(value), (_, entry: unknown) =>
    entry && typeof entry === "object" && !Array.isArray(entry)
      ? Object.fromEntries(Object.entries(entry).reverse())
      : entry,
  );
}
