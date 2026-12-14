import { z } from "zod";
import { monsterLargeFileSchema, monsterMediumFileSchema } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import { rawFileSchema } from "../../shared/extract/raw";
import { buildMonsterLarge, buildMonsterMedium } from "../../shared/monsters/monsters.build";
import { createGlyphLookup, type IconLookup } from "../../shared/icons";
import { attachVerifiedCoveMonster } from "./verified-monsters.build";
import {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_LARGE_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
  type CoveMonsterCatalogIdentity,
} from "./monster-identities";

export {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_LARGE_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
};

const SOURCE_ROOT = "extract/extension/cove";
const PRINT_ROOT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/";

const envelopeSchema = z
  .object({
    cards: z.array(z.object({ id: z.string() }).passthrough()),
  })
  .passthrough();

function withLevel<
  const T extends { readonly id: string; readonly name: string; readonly pages: readonly number[] },
>(identities: readonly T[], level: 1 | 2 | 3): CoveMonsterCatalogIdentity[] {
  return identities.map((entry) => ({ ...entry, level }));
}

function selectBatch(
  raw: RawFile,
  parsed: unknown,
  category: "monster_medium" | "monster_large",
  identities: readonly CoveMonsterCatalogIdentity[],
) {
  if (raw.category !== category) throw new Error("Cove 怪物类别不符");
  const stem =
    category === "monster_medium"
      ? "DD_EN_COVE_CARDS_70_120_monsters_medium"
      : "DD_EN_COVE_CARDS_140x140_monster_large";
  const rows = envelopeSchema.parse(parsed);
  if (rows.source !== `raw/extension/cove/${category}.json`)
    throw new Error("Cove 怪物解析来源不符");
  const batch = identities.filter((entry) => entry.id.startsWith(`${category}:`));
  const cards = batch.map((entry) => {
    const matches = raw.cards.filter((card) => card.id === entry.id);
    const extracted = rows.cards.filter((card) => card.id === entry.id);
    if (matches.length !== 1 || extracted.length !== 1)
      throw new Error(`Cove 怪物缺失或重复：${entry.id}`);
    const card = matches[0]!;
    const row = extracted[0]!;
    if (
      card.source_set !== "extension" ||
      JSON.stringify(card.pages) !== JSON.stringify(entry.pages) ||
      card.copies !== entry.pages.length ||
      card.faces.front.file !== `${PRINT_ROOT}${stem}_FRONT.pdf` ||
      card.faces.back?.file !== `${PRINT_ROOT}${stem}_BACK.pdf` ||
      card.faces.back.page !== entry.pages[0] ||
      card.faces.front.page !== entry.pages[0] ||
      row.name !== entry.name ||
      row.level !== entry.level ||
      JSON.stringify(row.pages) !== JSON.stringify(entry.pages) ||
      row.copies !== card.copies ||
      !Array.isArray(row.issues) ||
      row.issues.length !== 0
    )
      throw new Error(`Cove 怪物身份、来源或解析结果不符：${entry.id}`);
    return { raw: card, parsed: row };
  });
  const copies = cards.reduce((sum, card) => sum + card.raw.copies, 0);
  return {
    raw: rawFileSchema.parse({
      ...raw,
      n_pages: copies,
      n_copies_total: copies,
      n_unique: cards.length,
      cards: cards.map((card) => card.raw),
    }),
    parsed: {
      ...rows,
      cards: cards.map((card) => card.parsed),
      failures: [],
      stats: { cards: cards.length, ok: cards.length, failed: 0, success_rate: 1 },
    },
  };
}

function buildCoveMonsterCatalog(
  input: {
    mediumRaw: RawFile;
    largeRaw: RawFile;
    mediumParsed: unknown;
    largeParsed: unknown;
    lookup?: IconLookup;
  },
  mediumIdentities: readonly CoveMonsterCatalogIdentity[],
  largeIdentities: readonly CoveMonsterCatalogIdentity[],
) {
  const medium = selectBatch(
    input.mediumRaw,
    input.mediumParsed,
    "monster_medium",
    mediumIdentities,
  );
  const large = selectBatch(input.largeRaw, input.largeParsed, "monster_large", largeIdentities);
  const lookup = input.lookup ?? createGlyphLookup();
  return {
    monster_medium: buildMonsterMedium(
      monsterMediumFileSchema.parse(medium.parsed),
      medium.raw,
      lookup,
      {
        sourceRoot: SOURCE_ROOT,
        mapCatalog: (cards) => cards.map(attachVerifiedCoveMonster),
      },
    ),
    monster_large: buildMonsterLarge(
      monsterLargeFileSchema.parse(large.parsed),
      large.raw,
      lookup,
      {
        sourceRoot: SOURCE_ROOT,
        mapCatalog: (cards) => cards.map(attachVerifiedCoveMonster),
      },
    ),
  };
}

/** 未核准图标、站姿与效果不填默认值，不登记生产牌堆。 */
export function buildCoveLevelOneMonsters(input: {
  mediumRaw: RawFile;
  largeRaw: RawFile;
  mediumParsed: unknown;
  largeParsed: unknown;
  lookup?: IconLookup;
}) {
  return buildCoveMonsterCatalog(
    input,
    withLevel(COVE_LEVEL_ONE_MONSTER_IDENTITIES, 1),
    withLevel(COVE_LEVEL_ONE_LARGE_IDENTITIES, 1),
  );
}

/** II／III 资料目录。 */
export function buildCoveHigherMonsters(input: {
  mediumRaw: RawFile;
  largeRaw: RawFile;
  mediumParsed: unknown;
  largeParsed: unknown;
  lookup?: IconLookup;
}) {
  return buildCoveMonsterCatalog(
    input,
    COVE_HIGHER_MONSTER_IDENTITIES.filter((entry) => entry.id.startsWith("monster_medium:")),
    COVE_HIGHER_MONSTER_IDENTITIES.filter((entry) => entry.id.startsWith("monster_large:")),
  );
}

/** 合并发布 I–III 级 Cove 普通怪物（与 Core / Warrens 同为 monster_medium + monster_large 两文件）。 */
export function buildCoveNormalMonsters(input: {
  mediumRaw: RawFile;
  largeRaw: RawFile;
  mediumParsed: unknown;
  largeParsed: unknown;
  lookup?: IconLookup;
}) {
  return buildCoveMonsterCatalog(
    input,
    [
      ...withLevel(COVE_LEVEL_ONE_MONSTER_IDENTITIES, 1),
      ...COVE_HIGHER_MONSTER_IDENTITIES.filter((entry) => entry.id.startsWith("monster_medium:")),
    ],
    [
      ...withLevel(COVE_LEVEL_ONE_LARGE_IDENTITIES, 1),
      ...COVE_HIGHER_MONSTER_IDENTITIES.filter((entry) => entry.id.startsWith("monster_large:")),
    ],
  );
}
