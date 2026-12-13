/** 对已序列化的只读目录按完整图标内容去重；同一图标的不同释义仍然分开。 */
export function serializeBattleEntries(
  entries: unknown,
  binding: "entries" | "default" = "entries",
): string {
  const icons = new Map<string, number>();
  function encode(value: unknown): string {
    if (!value || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(encode).join(",")}]`;
    if ("iconId" in value && "naming" in value) {
      const json = JSON.stringify(value);
      if (!icons.has(json)) icons.set(json, icons.size);
      return `icons[${icons.get(json)}]`;
    }
    return `{${Object.entries(value)
      .map(([key, field]) => `${JSON.stringify(key)}:${encode(field)}`)
      .join(",")}}`;
  }
  // 去掉 undefined 等非 JSON 字段，与开发服务器输出保持一致。
  const body = encode(JSON.parse(JSON.stringify(entries)));
  const declaration = binding === "default" ? "default " : "const entries=";
  return `const icons=[${[...icons.keys()].join(",")}]; export ${declaration}${body};`;
}

/** 构建期按完整内容共享目录条目；同卡号的历史差异绝不合并。 */
export function shareBattleCatalogs(catalogs: Readonly<Record<string, Record<string, unknown>>>) {
  const entries: unknown[] = [];
  const indices = new Map<string, number>();
  const reference = (value: unknown) => {
    const serialized = JSON.stringify(value);
    let index = indices.get(serialized);
    if (index === undefined) {
      index = entries.length;
      entries.push(value);
      indices.set(serialized, index);
    }
    return `entries[${index}]`;
  };
  const modules = Object.fromEntries(
    Object.entries(catalogs).map(([id, catalog]) => [
      id,
      `{${Object.entries(catalog)
        .map(
          ([key, value]) =>
            `${JSON.stringify(key)}:${
              Array.isArray(value) ? `[${value.map(reference).join(",")}]` : reference(value)
            }`,
        )
        .join(",")}}`,
    ]),
  );
  return { entries, modules };
}
