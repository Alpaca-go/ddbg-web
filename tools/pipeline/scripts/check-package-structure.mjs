import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));

const PACKS = ["core", "weald", "cove", "warrens"];
const EXTENSION_PACKS = ["weald", "cove", "warrens"];
const ENGINE_TYPE_DIRS = new Set([
  "battle",
  "bosses",
  "curios",
  "hamlet",
  "heroes",
  "monsters",
  "quests",
  "rooms",
  "tiles",
  "trinkets",
]);
const ENGINE_ROOT_FILES = new Set(["index.ts", "catalog.ts", "mechanics.ts"]);
const DATA_TYPE_DIRS = new Set([
  "bosses",
  "curios",
  "hamlet",
  "heroes",
  "monsters",
  "punchboard",
  "quests",
  "rooms",
  "tiles",
  "trinkets",
]);
const DATA_ROOT_FILES = new Set(["write.ts", "corebox.build.ts"]);
const TEST_EXTRA_DIRS = new Set(["__snapshots__"]);

const failures = [];

function entries(path, { optional = false } = {}) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    if (!optional) failures.push(`缺少目录：${path}`);
    return [];
  }
}

function walkFiles(dir, prefix = "") {
  const result = [];
  for (const entry of entries(dir, { optional: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walkFiles(full, rel));
    else result.push({ name: entry.name, rel });
  }
  return result;
}

function checkPack(area, pack, typeDirs, rootFiles) {
  const base = `${root}/packages/${area}/src/${pack}`;
  for (const entry of entries(base)) {
    const allowed = entry.isDirectory() ? typeDirs.has(entry.name) : rootFiles.has(entry.name);
    if (!allowed)
      failures.push(
        `${area}/${pack} 顶层不允许 ${entry.isDirectory() ? "目录" : "文件"}：${entry.name}`,
      );
  }
}

function checkTests(area, pack, typeDirs) {
  const base = `${root}/packages/${area}/tests/${pack}`;
  for (const entry of entries(base)) {
    if (entry.isDirectory()) {
      if (!typeDirs.has(entry.name) && !TEST_EXTRA_DIRS.has(entry.name))
        failures.push(`${area} tests/${pack} 顶层不允许目录：${entry.name}`);
      continue;
    }
    if (area === "data")
      failures.push(`data tests/${pack} 顶层不允许散落测试文件（应归入类型目录）：${entry.name}`);
    if (area === "engine" && entry.name !== "mechanics.test.ts")
      failures.push(
        `engine tests/${pack} 顶层只允许 mechanics.test.ts（其余应归入类型目录）：${entry.name}`,
      );
  }
}

function checkSrcFileTypesAndPrefixes(area, pack) {
  const base = `${root}/packages/${area}/src/${pack}`;
  const packPrefix = new RegExp(`^${pack}-(?!\\d{2}-)`);
  for (const { name, rel } of walkFiles(base)) {
    if (name !== "README.md" && !name.endsWith(".ts")) {
      failures.push(`${area}/${pack}/${rel} 只允许 .ts 文件（或 README.md）`);
      continue;
    }
    if (area === "data" && name.endsWith(".ts")) {
      const stem = name.endsWith(".build.ts")
        ? name.slice(0, -".build.ts".length)
        : name.slice(0, -3);
      if (stem.includes("."))
        failures.push(`data/${pack}/${rel} 存在非规范多点后缀（只允许 .ts / .build.ts）`);
    }
    if ((area === "data" || EXTENSION_PACKS.includes(pack)) && packPrefix.test(name)) {
      failures.push(`${area}/${pack}/${rel} 不允许携带包前缀 ${pack}-`);
    }
  }
}

function checkDataPackContents(pack) {
  const base = `${root}/packages/data/src/${pack}`;
  const questFiles = entries(`${base}/quests`, { optional: true })
    .filter((e) => !e.isDirectory())
    .map((e) => e.name);
  if (questFiles.includes("quest-definitions.ts")) {
    const perQuest = questFiles.filter((name) => /^p\d{3}-.+\.ts$/.test(name));
    if (perQuest.length === 0)
      failures.push(`data/${pack}/quests/ 含 quest-definitions.ts，但缺少逐任务 pNNN-*.ts 文件`);
  }

  const bossEntries = entries(`${base}/bosses`, { optional: true });
  for (const entry of bossEntries) {
    if (!entry.isDirectory()) {
      if (!/^boss-/.test(entry.name))
        failures.push(`data/${pack}/bosses/${entry.name} 应归入 bosses/<boss>/ 子目录`);
      continue;
    }
    if (EXTENSION_PACKS.includes(pack)) {
      const boss = entry.name;
      const bossFiles = entries(`${base}/bosses/${boss}`, { optional: true })
        .filter((e) => !e.isDirectory())
        .map((e) => e.name);
      if (!bossFiles.includes(`${boss}.ts`) || !bossFiles.includes(`${boss}-higher.ts`)) {
        failures.push(`data/${pack}/bosses/${boss}/ 必须包含 ${boss}.ts 与 ${boss}-higher.ts`);
      }
      for (const name of bossFiles) {
        if (name.endsWith(".build.ts") && name !== `${boss}.build.ts`) {
          failures.push(`data/${pack}/bosses/${boss}/${name} 构建器应命名为 ${boss}.build.ts`);
        }
      }
    }
  }

  if (EXTENSION_PACKS.includes(pack)) {
    const tileFiles = entries(`${base}/tiles`, { optional: true })
      .filter((e) => !e.isDirectory())
      .map((e) => e.name);
    if (
      !tileFiles.includes("room-tile-geometry.ts") ||
      !tileFiles.includes("room-tile-geometry.build.ts")
    ) {
      failures.push(`data/${pack}/tiles/ 缺少 room-tile-geometry.{ts,build.ts}`);
    }
    const perTile = tileFiles.filter((name) =>
      new RegExp(`^${pack}-\\d{2}-.+-room-tile\\.build\\.ts$`).test(name),
    );
    if (perTile.length === 0)
      failures.push(`data/${pack}/tiles/ 缺少逐房 ${pack}-NN-<room>-room-tile.build.ts 文件`);
  }
}

function checkEnginePackContents(pack) {
  const roomFiles = entries(`${root}/packages/engine/src/${pack}/rooms`, { optional: true })
    .filter((e) => !e.isDirectory())
    .map((e) => e.name);
  for (const name of roomFiles) {
    if (name.startsWith("battle-"))
      failures.push(
        `engine/${pack}/rooms/${name} 不允许 battle-* 命名（应使用 <location>-NN-<room>-battle.ts）`,
      );
  }
}

for (const pack of PACKS) {
  checkPack("engine", pack, ENGINE_TYPE_DIRS, ENGINE_ROOT_FILES);
  checkPack("data", pack, DATA_TYPE_DIRS, DATA_ROOT_FILES);
  checkTests("engine", pack, ENGINE_TYPE_DIRS);
  checkTests("data", pack, DATA_TYPE_DIRS);
  checkSrcFileTypesAndPrefixes("engine", pack);
  checkSrcFileTypesAndPrefixes("data", pack);
  checkDataPackContents(pack);
  checkEnginePackContents(pack);
}

if (failures.length) {
  console.error("扩展包结构不符合 docs/repo-layout.md#扩展包结构标准：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`扩展包结构检查通过（${PACKS.join(" / ")}）。`);
}
