import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));

const PACKS = ["core", "weald", "cove", "warrens"];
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
const TEST_EXTRA_DIRS = new Set(["dictionary", "__snapshots__"]);

const failures = [];

function entries(path) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    failures.push(`缺少目录：${path}`);
    return [];
  }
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
    if (!entry.isDirectory()) continue;
    if (!typeDirs.has(entry.name) && !TEST_EXTRA_DIRS.has(entry.name))
      failures.push(`${area} tests/${pack} 顶层不允许目录：${entry.name}`);
  }
}

for (const pack of PACKS) {
  checkPack("engine", pack, ENGINE_TYPE_DIRS, ENGINE_ROOT_FILES);
  checkPack("data", pack, DATA_TYPE_DIRS, DATA_ROOT_FILES);
  checkTests("engine", pack, ENGINE_TYPE_DIRS);
  checkTests("data", pack, DATA_TYPE_DIRS);
}

if (failures.length) {
  console.error("扩展包结构不符合 docs/package-structure-standard.md：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`扩展包结构检查通过（${PACKS.join(" / ")}）。`);
}
