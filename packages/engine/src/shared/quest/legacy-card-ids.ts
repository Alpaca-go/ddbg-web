import rooms from "../../../../data/normalized/corebox/room.json";
import tiles from "../../../../data/normalized/corebox/room_tile_geometry.json";
import stygian from "../../../../data/normalized/corebox/stygian_rooms.json";
import {
  HERO_SKILL_BASE,
  heroSkillIdForPage,
} from "../../../../data/src/core/heroes/hero-registry";

const printPage = (page: number) => `p${String(page).padStart(3, "0")}`;
const legacySingleFaceTilePages = new Set([1, 10, 11, 12]);

/** 54 面旧 hero_stat rawId:face → canonical ID 映射（免打包 297 KB 完整 hero_stat.json）。 */
export const LEGACY_HERO_STAT_ALIASES: readonly (readonly [string, string])[] = [
  ["hero_stat:p001:front", "hero_stat:core:h01:p001:front"],
  ["hero_stat:p001:back", "hero_stat:core:h01:p001:back"],
  ["hero_stat:p002:front", "hero_stat:core:h01:p002:front"],
  ["hero_stat:p003:front", "hero_stat:core:h02:p003:front"],
  ["hero_stat:p003:back", "hero_stat:core:h02:p003:back"],
  ["hero_stat:p004:front", "hero_stat:core:h02:p004:front"],
  ["hero_stat:p007:front", "hero_stat:core:h04:p007:front"],
  ["hero_stat:p007:back", "hero_stat:core:h04:p007:back"],
  ["hero_stat:p008:front", "hero_stat:core:h04:p008:front"],
  ["hero_stat:p009:front", "hero_stat:core:h05:p009:front"],
  ["hero_stat:p009:back", "hero_stat:core:h05:p009:back"],
  ["hero_stat:p010:front", "hero_stat:core:h05:p010:front"],
  ["hero_stat:p005:front", "hero_stat:core:h03:p005:front"],
  ["hero_stat:p005:back", "hero_stat:core:h03:p005:back"],
  ["hero_stat:p006:front", "hero_stat:core:h03:p006:front"],
  ["hero_stat:p013:front", "hero_stat:core:h07:p013:front"],
  ["hero_stat:p013:back", "hero_stat:core:h07:p013:back"],
  ["hero_stat:p014:front", "hero_stat:core:h07:p014:front"],
  ["hero_stat:p017:front", "hero_stat:core:h09:p017:front"],
  ["hero_stat:p017:back", "hero_stat:core:h09:p017:back"],
  ["hero_stat:p018:front", "hero_stat:core:h09:p018:front"],
  ["hero_stat:p019:front", "hero_stat:core:h10:p019:front"],
  ["hero_stat:p019:back", "hero_stat:core:h10:p019:back"],
  ["hero_stat:p020:front", "hero_stat:core:h10:p020:front"],
  ["hero_stat:p011:front", "hero_stat:core:h06:p011:front"],
  ["hero_stat:p011:back", "hero_stat:core:h06:p011:back"],
  ["hero_stat:p012:front", "hero_stat:core:h06:p012:front"],
  ["hero_stat:p015:front", "hero_stat:core:h08:p015:front"],
  ["hero_stat:p015:back", "hero_stat:core:h08:p015:back"],
  ["hero_stat:p016:front", "hero_stat:core:h08:p016:front"],
  ["hero_stat:p021:front", "hero_stat:core:h11:p021:front"],
  ["hero_stat:p022:front", "hero_stat:core:h11:p022:front"],
  ["hero_stat:p023:front", "hero_stat:core:h11:p023:front"],
  ["hero_stat:warrens:leper:p001:front", "hero_stat:warrens:h14:p028:front"],
  ["hero_stat:warrens:leper:p001:back", "hero_stat:warrens:h14:p028:back"],
  ["hero_stat:warrens:leper:p002:front", "hero_stat:warrens:h14:p029:front"],
  ["hero_stat:warrens:antiquarian:p001:front", "hero_stat:warrens:h15:p030:front"],
  ["hero_stat:warrens:antiquarian:p001:back", "hero_stat:warrens:h15:p030:back"],
  ["hero_stat:warrens:antiquarian:p002:front", "hero_stat:warrens:h15:p031:front"],
  ["hero_stat:cove:flagellant:p001:front", "hero_stat:cove:h13:p026:front"],
  ["hero_stat:cove:flagellant:p001:back", "hero_stat:cove:h13:p026:back"],
  ["hero_stat:cove:flagellant:p002:front", "hero_stat:cove:h13:p027:front"],
  ["hero_stat:cove:man-at-arms:p001:front", "hero_stat:cove:h12:p024:front"],
  ["hero_stat:cove:man-at-arms:p001:back", "hero_stat:cove:h12:p024:back"],
  ["hero_stat:cove:man-at-arms:p002:front", "hero_stat:cove:h12:p025:front"],
  ["hero_stat:weald:houndmaster:p001:front", "hero_stat:weald:h17:p034:front"],
  ["hero_stat:weald:houndmaster:p001:back", "hero_stat:weald:h17:p034:back"],
  ["hero_stat:weald:houndmaster:p002:front", "hero_stat:weald:h17:p035:front"],
  ["hero_stat:weald:shieldbreaker:p001:front", "hero_stat:weald:h16:p032:front"],
  ["hero_stat:weald:shieldbreaker:p001:back", "hero_stat:weald:h16:p032:back"],
  ["hero_stat:weald:shieldbreaker:p002:front", "hero_stat:weald:h16:p033:front"],
  ["hero_stat:musketeer:musketeer:p001:front", "hero_stat:musketeer:h18:p036:front"],
  ["hero_stat:musketeer:musketeer:p001:back", "hero_stat:musketeer:h18:p036:back"],
  ["hero_stat:musketeer:musketeer:p002:front", "hero_stat:musketeer:h18:p037:front"],
];

// Published before #815 (STAT), #817 (rooms) and #822 (SKILL).
const aliases = new Map<string, string>([
  ...rooms.cards.map((card) => [`room:${printPage(card.source.page)}`, card.id] as const),
  ...tiles.tiles.map((card) => {
    const { page, face } = card.source;
    const suffix = face === "front" && legacySingleFaceTilePages.has(page) ? "" : `:${face}`;
    return [`room_tile:${printPage(page)}${suffix}`, card.id] as const;
  }),
  ...stygian.cards.map((card) => [`stygian_room:${printPage(card.source.page)}`, card.id] as const),
  ...LEGACY_HERO_STAT_ALIASES,
  ...Array.from({ length: HERO_SKILL_BASE.MUSKETEER - 1 }, (_, index) => {
    const page = index + 1;
    return [`hero_skill:${printPage(page)}`, heroSkillIdForPage(page)] as const;
  }),
  ...Array.from(
    { length: 21 },
    (_, index) =>
      [
        `hero_skill:musketeer:${printPage(index + 1)}`,
        heroSkillIdForPage(HERO_SKILL_BASE.MUSKETEER + index),
      ] as const,
  ),
]);

function migrateId(value: string, onAlias?: () => void): string {
  // Choice IDs and room instances can embed a canonical card identity between separators.
  return value.replace(
    /(?<![\w-])(?:room:p\d{3}|room_tile:p\d{3}(?::(?:front|back))?|stygian_room:p\d{3}|hero_stat:(?:[a-z-]+:)*p\d{3}:(?:front|back)|hero_skill:(?:musketeer:)?p\d{3})(?![\w-])/g,
    (id) => {
      const replacement = aliases.get(id);
      if (replacement !== undefined) onAlias?.();
      return replacement ?? id;
    },
  );
}

/** Only a save read may interpret historical identifiers. Raw print provenance remains literal. */
export function migrateLegacyCardIds(
  value: unknown,
  skillSources: ReadonlyMap<string, unknown>,
  onAlias: () => void,
): unknown {
  if (typeof value === "string") return migrateId(value, onAlias);
  if (Array.isArray(value))
    return value.map((entry) => migrateLegacyCardIds(entry, skillSources, onAlias));
  if (!value || typeof value !== "object") return value;
  const entries = Object.entries(value);
  const migrated = new Map<string, unknown>();
  for (const [key, field] of entries) {
    const nextKey = migrateId(key, onAlias);
    if (migrated.has(nextKey)) throw new Error("旧卡牌 ID 迁移产生重复键");
    migrated.set(
      nextKey,
      key === "rawId" ? field : migrateLegacyCardIds(field, skillSources, onAlias),
    );
  }
  const oldId = (value as Record<string, unknown>).id;
  if (
    typeof oldId === "string" &&
    "pages" in value &&
    "effect_lines" in value &&
    !("source" in value)
  ) {
    const newId = aliases.get(oldId);
    const source = newId && skillSources.get(newId);
    if (source) migrated.set("source", source);
  }
  return Object.fromEntries(migrated);
}
