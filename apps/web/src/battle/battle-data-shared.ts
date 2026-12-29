/** 生产构建共享重复字符串与对象字段名。只按完整内容复用图标，保留不同释义。 */
export function serializeBattleEntries(
  entries: unknown,
  binding: "entries" | "default" = "entries",
): string {
  const icons = new Map<string, number>();
  // 低频或太短的值保留字面量，以免声明本身更占空间。
  const minUses = 5;
  const shapes = new Map<string, number>();
  const strings = new Map<string, number>();
  const refs = new Map<string, string>();
  const rows = new Map<string, string>();
  const definitions: string[] = [];
  const data = JSON.parse(JSON.stringify(entries), (_, value) => {
    if (typeof value === "string" && value.length >= 10)
      strings.set(value, (strings.get(value) ?? 0) + 1);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const shape = JSON.stringify(Object.keys(value));
      shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
    }
    return value;
  });
  function encode(value: unknown): string {
    if (typeof value === "string" && (strings.get(value) ?? 0) >= minUses) {
      if (!refs.has(value)) {
        const name = "text" + refs.size;
        refs.set(value, name);
        definitions.push("const " + name + "=" + JSON.stringify(value) + ";");
      }
      return refs.get(value)!;
    }
    if (!value || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(encode).join(",")}]`;
    if ("key" in value && "naming" in value) {
      const json = JSON.stringify(value);
      if (!icons.has(json)) icons.set(json, icons.size);
      return `icons[${icons.get(json)}]`;
    }
    // 相同键序列共用构造函数；每次仍生成独立对象，保留字段顺序。
    const keys = Object.keys(value);
    const shape = JSON.stringify(keys);
    if (keys.length && (shapes.get(shape) ?? 0) >= minUses) {
      let name = rows.get(shape);
      if (!name) {
        name = "row" + rows.size;
        rows.set(shape, name);
        const args = keys.map((_, index) => "v" + index);
        const fields = keys.map((key, index) => JSON.stringify(key) + ":" + args[index]);
        definitions.push(`const ${name}=(${args.join(",")})=>({${fields.join(",")}});`);
      }
      return `${name}(${Object.values(value).map(encode).join(",")})`;
    }
    return `{${Object.entries(value)
      .map(([key, field]) => `${JSON.stringify(key)}:${encode(field)}`)
      .join(",")}}`;
  }
  const body = encode(data);
  const declaration = binding === "default" ? "default " : "const entries=";
  return `${definitions.join("")}const icons=[${[...icons.keys()].join(",")}]; export ${declaration}${body};`;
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
