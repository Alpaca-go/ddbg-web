import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictDir = join(root, "packages/data/dictionary");
const effectsPath = join(dictDir, "icon-effects.json");
const glyphMapPath = join(dictDir, "glyph-map.json");

const effects = JSON.parse(readFileSync(effectsPath, "utf8"));
const glyphMap = JSON.parse(readFileSync(glyphMapPath, "utf8"));

const semanticKeys = new Set(effects.entries.map((entry) => entry.key));
const artIgnoreKeys = new Set(effects.artIgnoreKeys);
const settledStatuses = new Set(["confirmed", "confirmed_rulebook", "decor"]);
const glyphPattern = /^[0-9a-f]{10}$/;

if (glyphMap.schema !== "ddbg-glyph-map-v1") {
  throw new Error(`glyph-map.json schema 异常：${String(glyphMap.schema)}`);
}
if (!Array.isArray(glyphMap.glyphs) || glyphMap.glyphs.length === 0) {
  throw new Error("glyph-map.json 缺少有效的 glyphs 列表");
}
if (glyphMap.glyphCount !== glyphMap.glyphs.length) {
  throw new Error(
    `glyph-map.json glyphCount (${glyphMap.glyphCount}) 与实际条数 (${glyphMap.glyphs.length}) 不一致`,
  );
}

const seenGlyphs = new Set();
for (const [index, entry] of glyphMap.glyphs.entries()) {
  if (typeof entry.glyph !== "string" || !glyphPattern.test(entry.glyph)) {
    throw new Error(`glyph-map.json 第 ${index} 项哈希格式非法：${String(entry.glyph)}`);
  }
  if (seenGlyphs.has(entry.glyph)) {
    throw new Error(`glyph-map.json 存在重复哈希：${entry.glyph}`);
  }
  seenGlyphs.add(entry.glyph);

  if (entry.rank !== index + 1) {
    throw new Error(
      `glyph-map.json 第 ${index} 项 rank (${entry.rank}) 不连续，预期 ${index + 1} (${entry.glyph})`,
    );
  }
  if (!settledStatuses.has(entry.status)) {
    throw new Error(`glyph-map.json 存在未结案状态 ${entry.status} (${entry.glyph})`);
  }
  if (entry.target === "art_ignore") {
    if (!artIgnoreKeys.has(entry.artCategory)) {
      throw new Error(
        `glyph-map.json artCategory 未在表 A 登记：${String(entry.artCategory)} (${entry.glyph})`,
      );
    }
  } else {
    if (!semanticKeys.has(entry.target)) {
      throw new Error(
        `glyph-map.json target 未在表 A 登记：${String(entry.target)} (${entry.glyph})`,
      );
    }
    if (entry.artCategory !== undefined) {
      throw new Error(`glyph-map.json 有效语义条目不得携带 artCategory (${entry.glyph})`);
    }
  }
}

const json = await prettier.format(JSON.stringify(glyphMap), {
  ...(await prettier.resolveConfig(glyphMapPath)),
  filepath: glyphMapPath,
});

if (process.argv.includes("--check")) {
  if (readFileSync(glyphMapPath, "utf8").replace(/\r\n/g, "\n") !== json) {
    throw new Error("表 B glyph-map.json 格式与 Prettier 规范不一致");
  }
} else {
  writeFileSync(glyphMapPath, json, "utf8");
}
