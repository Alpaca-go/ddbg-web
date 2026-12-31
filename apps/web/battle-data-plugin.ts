import approvedMonsters from "../../packages/data/src/core/monsters/approved-monster-catalog";
import approvedRuins from "../../packages/data/src/core/tiles/approved-ruins-catalog";
import approvedTrinkets from "../../packages/data/src/core/trinkets/approved-trinket-catalog";
import { CONTENT_PACKS } from "../../packages/data/src/shared/content-packs";
import {
  readHeroSkillStanceMarks,
  HERO_SKILL_STANCE_DISPLAY_ORDER,
  readPrintedRange,
} from "../../packages/engine/src/core/heroes/hero-skill";
import { collectVerifiedSkillBadges } from "./src/battle/skill-badges";
import { DARKEST_BOSS_CATALOG_CARD_IDS } from "../../packages/engine/src/core/bosses/darkest/darkest-boss-catalog";
import { RUINS_BOSS_CATALOG_CARD_IDS } from "../../packages/engine/src/core/bosses/ruins/ruins-combat-levels";
import { monsterPoolFileSchema } from "../../packages/data/src/core/monsters/monster-pool";
import { darkestMonsterPoolFileSchema } from "../../packages/data/src/core/monsters/darkest-monster-pool";
import { coreHigherSkillAvailable } from "../../packages/engine/src/core/heroes/higher-skill-catalog";
import { readFileSync } from "node:fs";
import { hasApprovedHigherMonsterFields } from "../../packages/data/src/core/monsters/verified-monster-entry";
import { loadIconEffectsCatalog } from "../../packages/data/src/shared/dictionary/icon-effects";
import type { Plugin } from "vite";
import { createConditionPool } from "../../packages/engine/src/shared/core/conditions";
import { roomTileBattleAreas } from "../../packages/engine/src/shared/battle/room-tile-areas";
import { FORMAL_HERO_NAMES } from "../../packages/engine/src/core/heroes/formal-heroes";
import {
  embarkSkillAllowed,
  formalRosterPendingHeroStats,
  skillBelongsToFormalHero,
} from "../../packages/engine/src/shared/core/formal-roster-catalog";
import { diseaseFileSchema } from "../../packages/data/src/core/hamlet/disease";
import { normalizedHeroStatFileSchema } from "../../packages/data/src/core/heroes/hero-stat";
import { heroSkillIdForPage } from "../../packages/data/src/core/heroes/hero-registry";
import { serializeBattleEntries, shareBattleCatalogs } from "./src/battle/battle-data-shared";
import { roomTileGeometryFileSchema } from "../../packages/data/src/core/tiles/room-tile";
import {
  canonicalHeroSkillFileSchema,
  normalizedMonsterMediumFileSchema,
  normalizedMonsterLargeFileSchema,
  normalizedVirtueAfflictionFileSchema,
  normalizedQuirkFileSchema,
} from "../../packages/data/src/shared/schema";

import type { BattleData } from "./src/battle/battle-data-types";

const catalogNames = [
  "battle-data",
  "quest-battle-data",
  "quest-battle-data-v1",
  "quest-battle-data-v2",
] as const;
type CatalogName = (typeof catalogNames)[number];
const rosterName = "virtual:embark-roster";
const sharedName = "virtual:battle-shared-data";
const labelsName = "virtual:battle-icon-labels";
const virtualId = (name: CatalogName) => "virtual:" + name;
const resolvedId = (name: CatalogName) => "\0" + virtualId(name);

type RawIcon = {
  readonly key: string | null;
  readonly naming: string;
};

/** 仅保留运行时需要的图标字段；展示文案统一从语义效果解释表按 key 查表。 */
function slimIcon(icon: RawIcon) {
  return {
    key: icon.key,
    naming: icon.naming,
  };
}

type RawSegment =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "icon"; readonly icon: RawIcon };

function slimSegments(segments: readonly RawSegment[]) {
  return segments.map((seg) =>
    seg.type === "icon" ? { type: "icon" as const, icon: slimIcon(seg.icon) } : seg,
  );
}

function slimLines(lines: readonly (readonly RawSegment[])[]) {
  return lines.map((line) => slimSegments(line));
}

function slimUnlabeledNumbers<T extends { readonly anchor: Record<string, unknown> }>(
  list: readonly T[],
) {
  return list.map((entry) => {
    const a = entry.anchor;
    const anchor: Record<string, unknown> = { ...a };
    if (a.icon && typeof a.icon === "object") anchor.icon = slimIcon(a.icon as RawIcon);
    if (a.inside_icon && typeof a.inside_icon === "object")
      anchor.inside_icon = slimIcon(a.inside_icon as RawIcon);
    if (Array.isArray(a.icons)) anchor.icons = (a.icons as RawIcon[]).map((i) => slimIcon(i));
    return { ...entry, anchor };
  });
}

function slimHeroStat(card: Record<string, unknown>) {
  return {
    id: card.id,
    ...(card.rawId !== undefined ? { rawId: card.rawId } : {}),
    ...(card.face !== undefined ? { face: card.face } : {}),
    name: card.name,
    level: card.level,
    life: card.life,
    dodge: card.dodge,
    speed: card.speed,
    attributesVerified: card.attributesVerified,
    ...(card.rules !== undefined ? { rules: card.rules } : {}),
    ...(card.verification !== undefined ? { verification: card.verification } : {}),
  };
}

function slimHeroSkill(card: Record<string, unknown>) {
  const frontIcons = Array.isArray(card.front_icons)
    ? (card.front_icons as RawIcon[])
        .filter((icon) => typeof icon.key === "string" && icon.key.startsWith("target_"))
        .map((icon) => slimIcon(icon))
    : [];
  const backFace = card.back_face_skill as
    | { readonly lines: readonly (readonly RawSegment[])[]; readonly [k: string]: unknown }
    | undefined;
  return {
    id: card.id,
    ...(card.hero !== undefined ? { hero: card.hero } : {}),
    name: card.name,
    level: card.level,
    ...(card.source !== undefined ? { source: card.source } : {}),
    top_row_icons: Array.isArray(card.top_row_icons)
      ? (card.top_row_icons as RawIcon[]).map((icon) => slimIcon(icon))
      : [],
    front_icons: frontIcons,
    ...(Array.isArray(card.stats_line)
      ? { stats_line: slimSegments(card.stats_line as RawSegment[]) }
      : {}),
    ...(Array.isArray(card.effect_lines)
      ? { effect_lines: slimLines(card.effect_lines as RawSegment[][]) }
      : {}),
    ...(backFace
      ? {
          back_face_skill: {
            ...backFace,
            lines: slimLines(backFace.lines),
          },
        }
      : {}),
    ...(card.printed_labels !== undefined ? { printed_labels: card.printed_labels } : {}),
    ...(Array.isArray(card.unlabeled_numbers)
      ? {
          unlabeled_numbers: slimUnlabeledNumbers(
            card.unlabeled_numbers as { readonly anchor: Record<string, unknown> }[],
          ),
        }
      : {}),
    ...(card.rules !== undefined ? { rules: card.rules } : {}),
    verification: card.verification,
  };
}

function slimMonster(card: Record<string, unknown>) {
  const skills = Array.isArray(card.skills)
    ? (card.skills as Record<string, unknown>[]).map((skill) => ({
        slot: skill.slot,
        name: skill.name,
        target: skill.target,
        printed_labels: skill.printed_labels,
        unlabeled_numbers: slimUnlabeledNumbers(
          (skill.unlabeled_numbers ?? []) as { readonly anchor: Record<string, unknown> }[],
        ),
        effect_lines: slimLines((skill.effect_lines ?? []) as RawSegment[][]),
        lines: slimLines((skill.lines ?? []) as RawSegment[][]),
        ...(skill.rules !== undefined ? { rules: skill.rules } : {}),
      }))
    : [];
  return {
    id: card.id,
    name: card.name,
    level: card.level,
    copies: card.copies,
    type_position_tags: card.type_position_tags,
    life: card.life,
    dodge: card.dodge,
    speed: card.speed,
    ...(card.spawnEdge !== undefined ? { spawnEdge: card.spawnEdge } : {}),
    stanceSlots: card.stanceSlots,
    ...(card.innateProtection !== undefined ? { innateProtection: card.innateProtection } : {}),
    ...(card.stanceGroups !== undefined ? { stanceGroups: card.stanceGroups } : {}),
    ...(Array.isArray(card.resistances)
      ? { resistances: (card.resistances as RawIcon[]).map((icon) => slimIcon(icon)) }
      : {}),
    ...(Array.isArray(card.immunities)
      ? { immunities: (card.immunities as RawIcon[]).map((icon) => slimIcon(icon)) }
      : {}),
    ...(Array.isArray(card.header_unlabeled_numbers)
      ? {
          header_unlabeled_numbers: slimUnlabeledNumbers(
            card.header_unlabeled_numbers as { readonly anchor: Record<string, unknown> }[],
          ),
        }
      : {}),
    skills,
    ...(card.rules !== undefined ? { rules: card.rules } : {}),
    verification: card.verification,
  };
}

export function buildBattleCatalog(mode: CatalogName) {
  const read = (name: string): unknown =>
    JSON.parse(
      readFileSync(
        new URL(`../../packages/data/normalized/corebox/${name}.json`, import.meta.url),
        "utf8",
      ),
    );
  const questCatalog = mode !== "battle-data";
  const currentQuest = mode === "quest-battle-data";
  const sixHeroQuest = mode === "quest-battle-data-v2";
  const fiveHeroQuest = mode === "quest-battle-data-v1";
  const plagueDoctor = currentQuest || sixHeroQuest;
  const graveOccultist = currentQuest;
  const catalogNames = graveOccultist
    ? FORMAL_HERO_NAMES
    : plagueDoctor
      ? FORMAL_HERO_NAMES.filter((n) => n !== "GRAVE ROBBER" && n !== "OCCULTIST")
      : questCatalog
        ? FORMAL_HERO_NAMES.filter(
            (n) => n !== "PLAGUE DOCTOR" && n !== "GRAVE ROBBER" && n !== "OCCULTIST",
          )
        : FORMAL_HERO_NAMES.filter((n) =>
            ["CRUSADER", "HELLION", "HIGHWAYMAN", "VESTAL"].includes(n),
          );
  const verifiedHeroStats = normalizedHeroStatFileSchema
    .parse(read("hero_stat"))
    // 战役使用获批属性；普通战斗沙盒保留原四英雄。
    .cards.filter(
      (card) =>
        card.attributesVerified &&
        (questCatalog || card.level === 1) &&
        (catalogNames as readonly string[]).includes(card.name),
    );
  const heroStats = graveOccultist
    ? [
        ...verifiedHeroStats,
        ...formalRosterPendingHeroStats().filter((card) =>
          (catalogNames as readonly string[]).includes(card.name),
        ),
      ]
    : verifiedHeroStats;
  const conditions = createConditionPool(
    diseaseFileSchema.parse(read("disease")).cards,
    normalizedQuirkFileSchema.parse(read("quirk")).cards,
  );
  const resolveCards = normalizedVirtueAfflictionFileSchema.parse(read("virtue_affliction")).cards;
  if (
    resolveCards.length !== 10 ||
    resolveCards.some(
      (card) => card.role === null || card.verification.unverified || !card.rules?.turnStart,
    )
  )
    throw new Error("意志牌堆必须完整且效果已核实");
  // 已逐页核实的四核心 I/II/III：印刷 p001–042、p064–105，共 84 张。
  const skillIds = new Set(
    [1, 64].flatMap((start) => Array.from({ length: 42 }, (_, i) => heroSkillIdForPage(start + i))),
  );
  // 赏金猎人仅七张I级技能已接通，不随属性批准开放II/III级技能。
  if (questCatalog)
    for (let page = 43; page <= 61; page += 3) skillIds.add(heroSkillIdForPage(page));
  // 后续七技能/村庄能力已接通；仍只开放I级技能。
  if (plagueDoctor)
    for (let page = 127; page <= 145; page += 3) skillIds.add(heroSkillIdForPage(page));
  // GR I级七技能与 Pilfer 抽取已接（抽取不翻面）；Occ I级七技能与 Dark Ritual I–III 已接。
  if (graveOccultist) {
    for (let page = 169; page <= 187; page += 3) skillIds.add(heroSkillIdForPage(page));
    for (let page = 190; page <= 208; page += 3) skillIds.add(heroSkillIdForPage(page));
  }
  const allHeroSkills = canonicalHeroSkillFileSchema.parse(read("hero_skill")).cards;
  if (currentQuest)
    for (const card of allHeroSkills) if (coreHigherSkillAvailable(card)) skillIds.add(card.id);
  if (graveOccultist) {
    for (const card of allHeroSkills) {
      if (card.verification.unverified) continue;
      if (card.level !== 1 && !coreHigherSkillAvailable(card)) continue;
      if (!(catalogNames as readonly string[]).some((hero) => skillBelongsToFormalHero(hero, card)))
        continue;
      skillIds.add(card.id);
    }
  }
  const skills = allHeroSkills.filter(
    (card) => skillIds.has(card.id) && !card.verification.unverified,
  );
  const monsterIds = new Set([
    "monster_large:p003",
    "monster_medium:p053",
    "monster_large:p001",
    "monster_medium:p050",
    "monster_medium:p013",
    "monster_medium:p001",
    "monster_medium:p004",
    "monster_medium:p040",
    "monster_medium:p007",
    "monster_medium:p010",
    "monster_medium:p021",
    "monster_medium:p027",
    "monster_medium:p031",
    "monster_medium:p043",
    "monster_medium:p046",
    "monster_large:p002",
    "monster_medium:p018",
    "monster_medium:p024",
    "monster_medium:p034",
    "monster_medium:p037",
  ]);
  if (currentQuest) {
    // 正式战役的普通怪物目录覆盖完整抽牌池。大型怪以 combatCardId 找到真正的战斗面。
    for (const card of monsterPoolFileSchema.parse(read("monster_pool")).cards)
      monsterIds.add(card.combatCardId);
    for (const card of darkestMonsterPoolFileSchema.parse(read("darkest_monster_pool")).cards)
      monsterIds.add(card.combatCardId);
  }
  const monsters = [
    ...normalizedMonsterMediumFileSchema.parse(read("monster_medium")).cards,
    ...normalizedMonsterLargeFileSchema.parse(read("monster_large")).cards,
  ]
    .filter((card) => monsterIds.has(card.id) && !card.verification.unverified)
    .map((card) => {
      const edges = card.type_position_tags.filter((tag) => tag === "Front" || tag === "Back");
      if (edges.length !== 1) throw new Error("怪物缺少唯一印刷 Front / Back");
      if (!("skills" in card) || card.speed === undefined || !card.stanceGroups)
        throw new Error("怪物缺少已核实选招 / Speed");
      if (card.dodge === undefined) throw new Error(`怪物缺少核准 Dodge：${card.id}`);
      return {
        ...card,
        dodge: card.dodge,
        speed: card.speed,
        spawnEdge: edges[0] === "Front" ? "front" : "back",
        stanceSlots: card.type_position_tags.includes("Large") ? 2 : 1,
      };
    });
  const bossIds = new Set([...RUINS_BOSS_CATALOG_CARD_IDS, ...DARKEST_BOSS_CATALOG_CARD_IDS]);
  const bossMonsters = currentQuest
    ? [
        ...normalizedMonsterMediumFileSchema.parse(read("monster_medium")).cards,
        ...normalizedMonsterLargeFileSchema.parse(read("monster_large")).cards,
      ]
        .filter((c) => bossIds.has(c.id))
        .map((c) => {
          if (
            !("skills" in c) ||
            c.verification.unverified ||
            c.speed === undefined ||
            !c.stanceGroups
          )
            throw new Error(`Boss 战斗目录缺完整数据：${c.id}`);
          let dodge = c.dodge;
          if (dodge === undefined) {
            const printed = c.header_unlabeled_numbers.filter(
              (n) =>
                n.anchor.type === "beside_icon" &&
                n.anchor.inside_icon?.key === "dodge" &&
                n.anchor.inside_icon.naming === "confirmed",
            );
            const value = printed[0]?.numeric;
            if (printed.length !== 1 || typeof value !== "number" || !Number.isSafeInteger(value))
              throw new Error(`Boss 缺 Dodge：${c.id}`);
            dodge = value;
          }
          return {
            ...c,
            dodge,
            stanceSlots: c.type_position_tags.includes("Large") ? 2 : 1,
          };
        })
    : [];
  if (currentQuest && bossMonsters.length !== bossIds.size) throw new Error("Boss 目录身份不齐");
  const tile = roomTileGeometryFileSchema
    .parse(read("room_tile_geometry"))
    .tiles.find(
      (entry) => entry.id === "room_tile:ruins:01" && entry.rawId === "dungeon_tile:p001",
    );
  const expectedHeroStats = graveOccultist
    ? 54
    : sixHeroQuest
      ? 48
      : fiveHeroQuest
        ? 45
        : questCatalog
          ? 35
          : 4;
  const expectedSkills = skillIds.size;
  if (
    !tile ||
    !tile.usable ||
    tile.deployment?.printReview !== "verified" ||
    heroStats.length !== expectedHeroStats ||
    skills.length !== expectedSkills ||
    monsters.length !== monsterIds.size
  )
    throw new Error("战斗沙盒缺少获批卡牌，拒绝替换或补值");
  return {
    conditions,
    heroStats: heroStats.map((card) => slimHeroStat(card as unknown as Record<string, unknown>)),
    skills: skills.map((card) => slimHeroSkill(card as unknown as Record<string, unknown>)),
    monsters: monsters.map((card) => ({
      ...slimMonster(card as unknown as Record<string, unknown>),
      // 大型怪物的战斗卡与抽牌卡页码可能不同，必须保留入场核验所用的原页码。
      ...(hasApprovedHigherMonsterFields({
        id: card.id,
        name: card.name,
        level: card.level,
        pages: card.pages,
        speed: card.speed,
        stanceGroups: card.stanceGroups,
        ...(card.innateProtection !== undefined ? { innateProtection: card.innateProtection } : {}),
      })
        ? { pages: card.pages }
        : {}),
    })),
    ...(currentQuest
      ? {
          bossMonsters: bossMonsters.map((card) =>
            slimMonster(card as unknown as Record<string, unknown>),
          ),
        }
      : {}),
    resolveCards,
    deployment: tile.deployment,
    areas: roomTileBattleAreas(tile),
    tileName: tile.name,
  } satisfies Pick<BattleData, "conditions" | "deployment" | "areas" | "tileName"> &
    Record<string, unknown>;
}

/** 仅处理以默认导出读取的只读目录。开发服务器仍使用原生 JSON。 */
export function normalizedCatalogPlugin(): Plugin {
  // 这三个默认导出只包含同步核验后的数据。保留验证外部输入的 schema 与所有历史口径。
  const approved = new Map<string, unknown>([
    ["monsters/approved-monster-catalog.ts", approvedMonsters],
    ["tiles/approved-ruins-catalog.ts", approvedRuins],
    ["trinkets/approved-trinket-catalog.ts", approvedTrinkets],
  ]);
  const prefix = "\0virtual:normalized-catalog:";
  const filename =
    /\/(?:monster_(?:medium|large)(?:_higher)?|common_level3_monsters|pounder_companions|trinket)\.json$/;
  return {
    name: "compact-static-catalogs",
    apply: "build",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const art = source.endsWith("-print-art-map.json");
      if (!art && !filename.test(source)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved?.id.includes(art ? "/apps/web/src/card-art/" : "/packages/data/normalized/"))
        return null;
      return prefix + resolved.id + ".js";
    },
    load(id) {
      const relative = id.split("/packages/data/src/core/")[1];
      if (relative && approved.has(relative))
        return serializeBattleEntries(approved.get(relative), "default");
      if (!id.startsWith(prefix)) return null;
      const file = id.slice(prefix.length, -3);
      this.addWatchFile(file);
      return serializeBattleEntries(JSON.parse(readFileSync(file, "utf8")), "default");
    },
  };
}

/** 建队只展示正式目录中可选的一级技能；战术提示与战斗界面共用判定。 */
export function buildEmbarkRoster(catalog: Pick<BattleData, "heroStats" | "skills">) {
  const heroes = FORMAL_HERO_NAMES.map((name) => {
    const stat = catalog.heroStats.find((card) => card.name === name && card.level === 1);
    if (!stat) throw new Error("建队缺少一级属性卡：" + name);
    const skills = catalog.skills
      .filter((skill) => embarkSkillAllowed(name, skill))
      .map((skill) => {
        const marks = readHeroSkillStanceMarks(skill);
        const range = readPrintedRange(skill);
        const { statuses, shuffles } = collectVerifiedSkillBadges(skill);
        const support = skill.rules?.healSupport;
        return {
          id: skill.id,
          name: skill.name,
          stances: HERO_SKILL_STANCE_DISPLAY_ORDER.filter((stance) => marks?.[stance] === "lit"),
          attack: Boolean(skill.rules?.directAttack),
          reach:
            range.kind === "exact"
              ? range.distance === 0
                ? "同区"
                : "距离 " + range.distance
              : range.kind === "interval"
                ? "距离 " + range.min + "–" + range.max
                : "",
          targets: skill.rules?.targets,
          heal: Boolean(support?.hit?.heal),
          ...(support?.hit?.heal && {
            healing: {
              amount: support.hit.heal,
              targets: support.heroTargets,
              critical: support.critical?.heal,
              self: support.selfRange === true,
            },
          }),
          control:
            statuses.some((s) => s.scope === "target" && s.kind === "stun") ||
            shuffles.some((s) => s.scope === "target"),
          longRange:
            range.kind === "exact"
              ? range.distance >= 2
              : range.kind === "interval" && range.max >= 2,
        };
      });
    return { name, heroStatId: stat.id, skills };
  });
  return { heroes, contentPacks: CONTENT_PACKS };
}

/** 构建时校验目录并共享完全相同的条目。 */
export function battleDataPlugin(): Plugin {
  let building = false;
  let current: ReturnType<typeof buildBattleCatalog> | undefined;
  const catalogFor = (name: CatalogName) =>
    name === "quest-battle-data"
      ? (current ??= buildBattleCatalog(name))
      : buildBattleCatalog(name);
  let shared: ReturnType<typeof shareBattleCatalogs> | undefined;
  const readShared = () =>
    (shared ??= shareBattleCatalogs(
      Object.fromEntries(catalogNames.map((name) => [name, catalogFor(name)])),
    ));

  return {
    name: "battle-sandbox-data",
    configResolved(config) {
      building = config.command === "build";
      shared = undefined;
      current = undefined;
    },
    resolveId(id) {
      if (
        id === rosterName ||
        id === labelsName ||
        id === sharedName ||
        catalogNames.some((name) => virtualId(name) === id)
      )
        return "\0" + id;
      return null;
    },
    load(id) {
      if (id === "\0" + rosterName) {
        const roster = buildEmbarkRoster(catalogFor("quest-battle-data") as unknown as BattleData);
        return "export const roster = " + JSON.stringify(roster) + ";";
      }
      // 仅供界面按语义 key 展示中文与规则提示，避免前端耦合底层印刷哈希词典。
      if (id === "\0" + labelsName) {
        const catalog = loadIconEffectsCatalog();
        const labels = Object.fromEntries(
          catalog.entries.map((entry) => [entry.key, { ...entry.display, role: entry.role }]),
        );
        return (
          "export const iconLabels = " +
          JSON.stringify(labels) +
          ";\nexport const artIgnoreIconKeys = " +
          JSON.stringify(catalog.artIgnoreKeys) +
          ";"
        );
      }
      if (id === "\0" + sharedName) return serializeBattleEntries(readShared().entries);
      const name = catalogNames.find((candidate) => resolvedId(candidate) === id);
      if (!name) return null;
      if (building)
        return (
          "import { entries } from " +
          JSON.stringify(sharedName) +
          "; export const battleData = " +
          readShared().modules[name] +
          ";"
        );
      return "export const battleData = " + JSON.stringify(catalogFor(name)) + ";";
    },
  };
}
