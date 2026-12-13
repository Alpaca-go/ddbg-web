import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictDir = join(root, "packages/data/dictionary");
const baselinePath = join(dictDir, "icon-dictionary-v1.8.json");
const additionsPath = join(dictDir, "print-icon-additions.json");
const overridesPath = join(dictDir, "glyph-overrides.json");
const effectsPath = join(dictDir, "icon-effects.json");
const outputPath = join(dictDir, "glyph-map.json");

const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
const additions = JSON.parse(readFileSync(additionsPath, "utf8"));
const overridesFile = JSON.parse(readFileSync(overridesPath, "utf8"));
const effects = JSON.parse(readFileSync(effectsPath, "utf8"));

const semanticKeys = new Set(effects.entries.map((entry) => entry.key));
const artIgnoreKeys = new Set(effects.artIgnoreKeys);

const KEY_CONSOLIDATION = {
  bleed_resist: "bleed",
  blight_resist: "blight",
  debuff_resist: "debuff",
  shuffle_resist: "shuffle",
  crit_damage: "damage",
  loot_token_placement: "loot_token",
};

const ROOM_TYPE_BY_MEANING_EN = {
  "Empty Room": "room_empty",
  "Dark Room": "room_dark",
  "Curio Room": "room_curio",
  "Trap Room": "room_trap",
  "Treasure Room": "room_treasure",
  "Lair Room": "room_lair",
  "Objective Room": "room_objective",
};

const overridesByGlyph = new Map();
for (const entry of overridesFile.overrides) {
  if (overridesByGlyph.has(entry.glyph)) {
    throw new Error(`glyph-overrides.json 哈希重复：${entry.glyph}`);
  }
  overridesByGlyph.set(entry.glyph, entry);
}

const seenGlyphs = new Set();
const usedOverrides = new Set();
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

  const override = overridesByGlyph.get(icon.iconId);
  let target;
  let artCategory;
  let status = icon.status;
  let source = icon.source;

  if (override) {
    if (override.rank !== icon.rank) {
      throw new Error(
        `glyph-overrides.json rank 不匹配：${icon.iconId} 期望 ${icon.rank}，实际 ${override.rank}`,
      );
    }
    usedOverrides.add(icon.iconId);
    status = override.status;
    source = override.source;
    if (override.target === "art_ignore") {
      if (!artIgnoreKeys.has(override.artCategory)) {
        throw new Error(`override artCategory 未登记：${override.artCategory} (${icon.iconId})`);
      }
      target = "art_ignore";
      artCategory = override.artCategory;
    } else if (override.target === null) {
      target = null;
    } else {
      if (!semanticKeys.has(override.target)) {
        throw new Error(`override target 未在表 A 登记：${override.target} (${icon.iconId})`);
      }
      target = override.target;
    }
  } else if (icon.key === "bleed_blight") {
    // 历史上将并排的两个独立状态图标误标为组合 key，回到待拆分队列等待目视拆为 bleed / blight。
    target = null;
    status = "needs_review";
  } else if (
    icon.status === "unreviewed" ||
    icon.status === "unsure" ||
    icon.status === "needs_review"
  ) {
    target = null;
  } else if (icon.status === "decor" || artIgnoreKeys.has(icon.key)) {
    const category = icon.status === "decor" ? "decor" : icon.key;
    if (!artIgnoreKeys.has(category)) {
      throw new Error(`表 B 美术忽略类别未在表 A artIgnoreKeys 登记：${category} (${icon.iconId})`);
    }
    target = "art_ignore";
    artCategory = category;
  } else if (icon.key === "room_type") {
    const mappedRoom = ROOM_TYPE_BY_MEANING_EN[icon.meaning_en];
    if (!mappedRoom || !semanticKeys.has(mappedRoom)) {
      throw new Error(`无法按 meaning_en 拆分 room_type：${icon.meaning_en} (${icon.iconId})`);
    }
    target = mappedRoom;
  } else {
    const normalizedKey = KEY_CONSOLIDATION[icon.key] ?? icon.key;
    if (!semanticKeys.has(normalizedKey)) {
      throw new Error(
        `表 B 语义 key 未在表 A icon-effects.json 登记：${normalizedKey} (${icon.iconId})`,
      );
    }
    target = normalizedKey;
  }

  glyphs.push({
    glyph: icon.iconId,
    rank: icon.rank,
    target,
    ...(artCategory ? { artCategory } : {}),
    status,
    ...(source ? { source } : {}),
    ...(icon.value !== null && icon.value !== undefined ? { value: icon.value } : {}),
    ...(icon.value_in_glyph ? { valueInGlyph: true } : {}),
  });
}

if (usedOverrides.size !== overridesByGlyph.size) {
  const unused = [...overridesByGlyph.keys()].filter((id) => !usedOverrides.has(id));
  throw new Error(`glyph-overrides.json 存在未命中基线词典的孤立哈希：${unused.join(", ")}`);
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
    throw new Error("构建期哈希归类表 glyph-map.json 与源词典、表 A 或拍板覆盖表不一致");
  }
} else {
  writeFileSync(outputPath, json, "utf8");
}
