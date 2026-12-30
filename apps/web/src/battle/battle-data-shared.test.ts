import { expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serializeBattleEntries, shareBattleCatalogs } from "./battle-data-shared";
import {
  battleDataPlugin,
  buildBattleCatalog,
  normalizedCatalogPlugin,
} from "../../battle-data-plugin";

it("生产目录默认导出逐字段保留原始怪物、饰品及卡图映射", async () => {
  const plugin = normalizedCatalogPlugin();
  const resolveId = plugin.resolveId as (source: string) => Promise<string | null>;
  const load = plugin.load as (id: string) => string;
  const context = {
    resolve: async (id: string) => ({ id }),
    addWatchFile: (file: string) => watched.push(file),
  };
  const watched: string[] = [];
  expect(await resolveId.call(context, "/other/monster_medium.json")).toBeNull();
  const art = resolve(import.meta.dirname, "../card-art");
  const files = [
    ...readdirSync(art)
      .filter((name) => name.endsWith("-print-art-map.json"))
      .map((name) => resolve(art, name)),
    ...["extension/warrens/monster_medium", "corebox/trinket"].map((name) =>
      resolve(import.meta.dirname, "../../../../packages/data/normalized", name + ".json"),
    ),
  ];
  for (const path of files) {
    const file = path.replaceAll("\\", "/");
    const id = await resolveId.call(context, file);
    const source = load.call(context, id!);
    const original = JSON.stringify(JSON.parse(readFileSync(file, "utf8")));
    expect(watched).toContain(file);
    expect(JSON.stringify(new Function(source.replace("export default ", "return "))())).toBe(
      original,
    );
    if (original.length > 5000) expect(source.length).toBeLessThan(original.length);
  }
});

it("构建共享条目保留目录顺序、空数组及同卡号历史差异", () => {
  const card = { id: "skill:1", damage: 2 };
  const catalogs = {
    current: { skills: [card, { id: "skill:2" }], monsters: [], level: 1 },
    old: { skills: [{ ...card }, { ...card, damage: 1 }], monsters: [], level: 1 },
  };
  const before = structuredClone(catalogs);
  const shared = shareBattleCatalogs(catalogs);
  for (const [id, catalog] of Object.entries(catalogs)) {
    // 表达式完全由本地构建函数生成，无外部输入。
    const restored = new Function("entries", `return (${shared.modules[id]});`)(shared.entries);
    expect(restored).toEqual(catalog);
  }
  expect(
    shared.entries.filter((entry) => JSON.stringify(entry) === JSON.stringify(card)),
  ).toHaveLength(1);
  expect(shared.entries).toContainEqual({ ...card, damage: 1 });
  expect(catalogs).toEqual(before);
});

it("四份真实构建目录共享前后逐项一致，历史目录不会混入新卡", () => {
  const load = battleDataPlugin().load as (id: string) => string;
  const catalogs = Object.fromEntries(
    (
      ["battle-data", "quest-battle-data", "quest-battle-data-v1", "quest-battle-data-v2"] as const
    ).map((id) => [id, buildBattleCatalog(id)]),
  );
  const shared = shareBattleCatalogs(catalogs);
  const source = serializeBattleEntries(shared.entries);
  const decoded = new Function(source.replace("export const entries=", "return "))();
  expect(JSON.stringify(decoded)).toBe(JSON.stringify(shared.entries));
  expect(source.length).toBeLessThan(JSON.stringify(shared.entries).length);
  for (const [id, catalog] of Object.entries(catalogs)) {
    const restored = new Function("entries", `return (${shared.modules[id]});`)(shared.entries);
    expect(restored).toEqual(catalog);
    expect(
      JSON.parse(load(`\0virtual:${id}`).slice("export const battleData = ".length, -1)),
    ).toEqual(catalog);
  }
  expect(JSON.stringify(shared).length).toBeLessThan(JSON.stringify(catalogs).length);
});

it("virtual:battle-icon-labels 从语义效果解释表输出按 key 索引的展示文案与忽略列表", () => {
  const load = battleDataPlugin().load as (id: string) => string;
  const source = load("\0virtual:battle-icon-labels");
  const mod = new Function(
    source
      .replace("export const iconLabels = ", "const iconLabels = ")
      .replace("export const artIgnoreIconKeys = ", "const artIgnoreIconKeys = ") +
      "\nreturn { iconLabels, artIgnoreIconKeys };",
  )() as {
    iconLabels: Record<string, { en: string; zh: string; summaryZh: string; role: string }>;
    artIgnoreIconKeys: string[];
  };
  expect(Object.keys(mod.iconLabels)).toHaveLength(66);
  expect(mod.iconLabels.bleed).toMatchObject({ en: "Bleed", zh: "流血", role: "effect" });
  expect(mod.iconLabels.bleed_resist).toBeUndefined();
  expect(mod.iconLabels.damage).toMatchObject({ en: "Damage", zh: "伤害", role: "effect" });
  expect(mod.iconLabels.loot_token).toMatchObject({
    en: "Loot Token",
    zh: "战利品标记",
    role: "resource",
  });
  expect(mod.iconLabels.room_treasure).toMatchObject({
    en: "Treasure Room",
    zh: "宝藏房",
    role: "board_and_rule",
  });
  expect(mod.iconLabels.stance_aggressive).toMatchObject({
    en: "Aggressive Stance",
    zh: "进攻站位",
    role: "stance",
  });
  expect(mod.iconLabels.range).toMatchObject({ en: "Range", zh: "射程", role: "stat" });
  expect(mod.artIgnoreIconKeys).toContain("self_plate");
  expect(mod.artIgnoreIconKeys).toContain("room_minimap_art");
  expect(mod.artIgnoreIconKeys).toContain("damage_or_heal_combined_marker");
  expect(mod.artIgnoreIconKeys).toContain("stance_unlit");
  expect(mod.artIgnoreIconKeys).toContain("tile_start_marker");
  expect(mod.artIgnoreIconKeys).toHaveLength(31);
});
