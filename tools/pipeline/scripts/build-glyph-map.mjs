import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictDir = join(root, "packages/data/dictionary");
const baselinePath = join(dictDir, "icon-dictionary-v1.8.json");
const additionsPath = join(dictDir, "print-icon-additions.json");
const effectsPath = join(dictDir, "icon-effects.json");
const outputPath = join(dictDir, "glyph-map.json");

const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
const additions = JSON.parse(readFileSync(additionsPath, "utf8"));
const effects = JSON.parse(readFileSync(effectsPath, "utf8"));

const semanticKeys = new Set(effects.entries.map((entry) => entry.key));
const artIgnoreKeys = new Set(effects.artIgnoreKeys);

const seenGlyphs = new Set();
const allIcons = [...baseline.icons, ...additions];
const glyphs = [];

for (const [index, icon] of allIcons.entries()) {
  if (seenGlyphs.has(icon.iconId)) {
    throw new Error(`表 B 哈希重复：${icon.iconId}`);
  }
  seenGlyphs.add(icon.iconId);
  if (icon.rank !== index + 1) {
    throw new Error(`表 B rank 不连续：期望 ${index + 1}，实际 ${icon.rank} (${icon.iconId})`);
  }

  let target;
  let artCategory;
  if (icon.status === "unreviewed" || icon.status === "unsure" || icon.status === "needs_review") {
    target = null;
  } else if (icon.status === "decor" || artIgnoreKeys.has(icon.key)) {
    const category = icon.status === "decor" ? "decor" : icon.key;
    if (!artIgnoreKeys.has(category)) {
      throw new Error(`表 B 美术忽略类别未在表 A artIgnoreKeys 登记：${category} (${icon.iconId})`);
    }
    target = "art_ignore";
    artCategory = category;
  } else {
    if (!semanticKeys.has(icon.key)) {
      throw new Error(
        `表 B 语义 key 未在表 A icon-effects.json 登记：${icon.key} (${icon.iconId})`,
      );
    }
    target = icon.key;
  }

  const entry = {
    glyph: icon.iconId,
    rank: icon.rank,
    target,
    ...(artCategory ? { artCategory } : {}),
    status: icon.status,
    ...(icon.source ? { source: icon.source } : {}),
    ...(icon.value !== null && icon.value !== undefined ? { value: icon.value } : {}),
    ...(icon.value_in_glyph ? { valueInGlyph: true } : {}),
  };
  glyphs.push(entry);
}

const output = {
  schema: "ddbg-glyph-map-v1",
  glyphCount: glyphs.length,
  glyphs,
};

const json = await prettier.format(JSON.stringify(output), {
  ...(await prettier.resolveConfig(outputPath)),
  filepath: outputPath,
});

if (process.argv.includes("--check")) {
  if (readFileSync(outputPath, "utf8").replace(/\r\n/g, "\n") !== json) {
    throw new Error("构建期哈希归类表 glyph-map.json 与源词典或表 A 不一致");
  }
} else {
  writeFileSync(outputPath, json, "utf8");
}
