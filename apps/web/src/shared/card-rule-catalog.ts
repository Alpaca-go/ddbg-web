import type { SkillSegment } from "@ddbg/engine";
import { basicQuests } from "../../../../packages/data/src/shared/quests/basic-quests";
import coreQuirks from "../../../../packages/data/normalized/corebox/quirk.json";
import coreDiseases from "../../../../packages/data/normalized/corebox/disease.json";
import coreResolveCards from "../../../../packages/data/normalized/corebox/virtue_affliction.json";
import { coreTrinkets } from "../../../../packages/data/src/core/trinkets/trinket-catalog";
import {
  ATTACK_TRINKET_RULES,
  type AttackTrinketDefinition,
} from "../../../../packages/data/src/core/trinkets/attack-trinket-rules";
import coreRooms from "../../../../packages/data/normalized/corebox/room.json";
import coreStygianRooms from "../../../../packages/data/normalized/corebox/stygian_rooms.json";
import coreQuests from "../../../../packages/data/normalized/corebox/quest_cards.json";
import wealdRooms from "../../../../packages/data/normalized/extension/weald/room.json";
import wealdStygianRooms from "../../../../packages/data/normalized/extension/weald/stygian_rooms.json";
import wealdQuests from "../../../../packages/data/normalized/extension/weald/quest_cards.json";
import wealdHigherQuests from "../../../../packages/data/normalized/extension/weald/higher_quests.json";
import coveRooms from "../../../../packages/data/normalized/extension/cove/room.json";
import coveStygianRooms from "../../../../packages/data/normalized/extension/cove/stygian_rooms.json";
import coveQuests from "../../../../packages/data/normalized/extension/cove/quest_cards.json";
import coveHigherQuests from "../../../../packages/data/normalized/extension/cove/higher_quests.json";
import warrensRooms from "../../../../packages/data/normalized/extension/warrens/room.json";
import warrensStygianRooms from "../../../../packages/data/normalized/extension/warrens/stygian_rooms.json";
import warrensQuests from "../../../../packages/data/normalized/extension/warrens/quest_cards.json";
import warrensHigherQuests from "../../../../packages/data/normalized/extension/warrens/higher_quests.json";

export type QuirkRuleInfo = {
  readonly id: string;
  readonly name: string;
  readonly polarity: "positive" | "negative" | null;
  readonly effectLines: readonly (readonly SkillSegment[])[];
};

export type DiseaseRuleInfo = {
  readonly id: string;
  readonly name: string;
  readonly effectLines: readonly (readonly SkillSegment[])[];
};

export type ResolveCardRuleInfo = {
  readonly id: string;
  readonly name: string;
  readonly role: "virtue" | "affliction" | null;
  readonly effectLines: readonly (readonly SkillSegment[])[];
};

export type TrinketHalfRuleInfo = {
  readonly cardId: string;
  readonly name: string;
  readonly level: number;
  readonly face: "upright" | "inverted";
  readonly effectLines: readonly (readonly SkillSegment[])[];
};

export type RoomRuleInfo = {
  readonly id: string;
  readonly name: string;
  readonly location: string;
  readonly number: number;
  readonly isStygian: boolean;
  readonly isBoss: boolean;
  readonly ruleLines: readonly string[];
  readonly summaryZh?: string;
};

export type QuestDistributionItem = {
  readonly kind: string;
  readonly iconKey: string;
  readonly count: number;
};

export type QuestRuleInfo = {
  readonly id: string;
  readonly name: string;
  readonly level: number | null;
  readonly restPoints: number | null;
  readonly xpLine?: string;
  readonly distribution: readonly QuestDistributionItem[];
  readonly specialRuleLines: readonly string[];
};

function linePlainText(line: readonly SkillSegment[]): string {
  return line
    .map((s) => (s.type === "text" ? s.text : ""))
    .join("")
    .trim();
}

function stripLeadingTitleLine(
  lines: readonly (readonly SkillSegment[])[],
  name: string,
): readonly (readonly SkillSegment[])[] {
  if (!lines.length) return [];
  const first = linePlainText(lines[0]!).toLowerCase();
  if (first === name.trim().toLowerCase()) return lines.slice(1);
  return lines;
}

const quirkMap = new Map<string, QuirkRuleInfo>(
  (
    coreQuirks.cards as readonly {
      id: string;
      name: string;
      polarity: "positive" | "negative" | null;
      lines: readonly (readonly SkillSegment[])[];
    }[]
  ).map((c) => [
    c.id,
    {
      id: c.id,
      name: c.name,
      polarity: c.polarity,
      effectLines: stripLeadingTitleLine(c.lines, c.name),
    },
  ]),
);

const diseaseMap = new Map<string, DiseaseRuleInfo>(
  (
    coreDiseases.cards as readonly {
      id: string;
      name: string;
      lines: readonly (readonly SkillSegment[])[];
    }[]
  ).map((c) => [
    c.id,
    {
      id: c.id,
      name: c.name,
      effectLines: stripLeadingTitleLine(c.lines, c.name),
    },
  ]),
);

const resolveMap = new Map<string, ResolveCardRuleInfo>(
  (
    coreResolveCards.cards as readonly {
      id: string;
      name: string;
      role: "virtue" | "affliction" | null;
      lines: readonly (readonly SkillSegment[])[];
    }[]
  ).map((c) => [
    c.id,
    {
      id: c.id,
      name: c.name,
      role: c.role,
      effectLines: stripLeadingTitleLine(c.lines, c.name),
    },
  ]),
);

type Trinket = (typeof coreTrinkets)[number];
const trinketMap = new Map<string, Trinket>(coreTrinkets.map((c) => [c.id, c]));
const attackRules = new Map<string, AttackTrinketDefinition>(Object.entries(ATTACK_TRINKET_RULES));

// 正面图标清单包含上下两个方向。仅按已核对的卡面和朝向恢复丢失的段，不把整张清单附在文字后。
function trinketLines(
  card: Trinket,
  face: TrinketHalfRuleInfo["face"],
): TrinketHalfRuleInfo["effectLines"] {
  const inverted = face === "inverted";
  const lines = (inverted && card.inverted_half ? card.inverted_half : card.upright_half)
    .effect_lines;
  const text = (text: string): SkillSegment => ({ type: "text", text });
  const icon = (key: string): SkillSegment => {
    const match = card.front_icons.find((i) => i.key === key && i.naming === "confirmed");
    return { type: "icon", icon: match ?? { key: null, naming: "unverified" } };
  };
  const rule = attackRules.get(card.id);
  if (
    !inverted &&
    rule?.stance &&
    !lines.flat().some((s) => s.type === "icon" && s.icon.key?.startsWith("stance_"))
  )
    return [[icon("stance_" + rule.stance), text(" 时，精准 +" + rule.accuracy)]];
  if (!inverted && card.id === "trinket:p005") return [[text("侦察时不承受"), icon("stress")]];
  if (!inverted && card.id === "trinket:p019")
    return [[icon("light"), text(" ≥ 3 时，"), icon("dodge"), text(" +2")]];
  if (rule?.light) {
    const low = (rule.light === "dark") !== inverted;
    return [
      [
        icon("light"),
        text(low ? " ≤ 3" : " ≥ 3"),
        ...(inverted
          ? [text(" 且技能命中时，不造成"), icon("damage")]
          : [text(" 时，暴击 +" + rule.crit)]),
      ],
    ];
  }
  return lines;
}

const ROOM_MINIMAP_ONLY_RE =
  /^(?:\{(?:occupancy_pips|occupancy_limit|loot_token|high_ground|area_d10_marker|room_number|location)\}|\s|!|\d+|-|—|–|BOSS)+$/i;

function extractRoomRuleLines(printedLines: readonly string[], roomName: string): string[] {
  const normalizedName = roomName.trim().toLowerCase();
  const out: string[] = [];
  for (const raw of printedLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const strippedTokens = trimmed.replace(/\{[a-z0-9_]+\}/g, "").trim();
    const afterNumber = strippedTokens
      .replace(/^\d+\s*[—–-]\s*/, "")
      .trim()
      .toLowerCase();
    if (afterNumber === normalizedName) continue;
    if (ROOM_MINIMAP_ONLY_RE.test(trimmed)) continue;
    out.push(trimmed);
  }
  return out;
}

type RawRoomCard = {
  readonly id: string;
  readonly name: string;
  readonly location: string;
  readonly number: number;
  readonly boss?: boolean;
  readonly replacesCardId?: string;
  readonly printedLines: readonly string[];
  readonly reviewedEffect?: { readonly summary?: string; readonly note?: string } | null;
};

const roomMap = new Map<string, RoomRuleInfo>();
function registerRooms(cards: readonly RawRoomCard[], isStygian: boolean) {
  for (const c of cards) {
    const summaryZh =
      typeof c.reviewedEffect?.summary === "string"
        ? c.reviewedEffect.summary
        : typeof c.reviewedEffect?.note === "string"
          ? c.reviewedEffect.note
          : undefined;
    roomMap.set(c.id, {
      id: c.id,
      name: c.name,
      location: c.location,
      number: c.number,
      isStygian,
      isBoss: Boolean(c.boss),
      ruleLines: extractRoomRuleLines(c.printedLines, c.name),
      ...(summaryZh ? { summaryZh } : {}),
    });
  }
}

registerRooms(coreRooms.cards as readonly RawRoomCard[], false);
registerRooms(coreStygianRooms.cards as readonly RawRoomCard[], true);
registerRooms(wealdRooms.cards as readonly RawRoomCard[], false);
registerRooms(wealdStygianRooms.cards as readonly RawRoomCard[], true);
registerRooms(coveRooms.cards as readonly RawRoomCard[], false);
registerRooms(coveStygianRooms.cards as readonly RawRoomCard[], true);
registerRooms(warrensRooms.cards as readonly RawRoomCard[], false);
registerRooms(warrensStygianRooms.cards as readonly RawRoomCard[], true);

const ROOM_KIND_TO_ICON: Readonly<Record<string, string>> = {
  objective: "room_objective",
  lair: "room_lair",
  curio: "room_curio",
  treasure: "room_treasure",
  dark: "room_dark",
  trap: "room_trap",
  empty: "room_empty",
};

const ROOM_KIND_ORDER = [
  "objective",
  "lair",
  "curio",
  "treasure",
  "dark",
  "trap",
  "empty",
] as const;

type RawQuestCountEntry = { readonly kind: string; readonly count: number };

type RawQuestCard = {
  readonly id: string;
  readonly name: string;
  readonly level?: number | null;
  readonly restPoints?: number | null;
  readonly printedLines?: readonly string[];
  readonly specialRuleLines?: readonly string[];
  readonly distribution?: {
    readonly counts?: readonly RawQuestCountEntry[] | Readonly<Record<string, number>>;
  } | null;
};

const basicQuestById = new Map(basicQuests.map((q) => [q.id, q]));

function normalizeQuestCounts(
  rawCounts: readonly RawQuestCountEntry[] | Readonly<Record<string, number>> | undefined,
): QuestDistributionItem[] {
  const byKind = new Map<string, number>();
  if (Array.isArray(rawCounts)) {
    for (const entry of rawCounts) {
      if (typeof entry.count === "number" && entry.count > 0) {
        byKind.set(entry.kind, (byKind.get(entry.kind) ?? 0) + entry.count);
      }
    }
  } else if (rawCounts && typeof rawCounts === "object") {
    for (const [kind, count] of Object.entries(rawCounts)) {
      if (typeof count === "number" && count > 0) byKind.set(kind, count);
    }
  }
  const distribution: QuestDistributionItem[] = [];
  for (const kind of ROOM_KIND_ORDER) {
    const count = byKind.get(kind);
    if (count && count > 0) {
      distribution.push({
        kind,
        iconKey: ROOM_KIND_TO_ICON[kind] ?? "room_empty",
        count,
      });
    }
  }
  return distribution;
}

function extractQuestXpLine(printedLines: readonly string[] | undefined): string | undefined {
  if (!printedLines?.length) return undefined;
  const idx = printedLines.findIndex((line) => line.trim() === "XP");
  if (idx >= 0 && printedLines[idx + 1]) return printedLines[idx + 1]!.trim();
  return printedLines.find((line) => /\bXp\b/i.test(line))?.trim();
}

const questMap = new Map<string, QuestRuleInfo>();
function registerQuests(cards: readonly RawQuestCard[]) {
  for (const c of cards) {
    const basic = basicQuestById.get(c.id);
    const distribution = normalizeQuestCounts(
      c.distribution?.counts ?? basic?.distribution?.counts,
    );
    const xpLine = extractQuestXpLine(c.printedLines);
    questMap.set(c.id, {
      id: c.id,
      name: c.name,
      level: typeof c.level === "number" ? c.level : null,
      restPoints: typeof c.restPoints === "number" ? c.restPoints : null,
      ...(xpLine ? { xpLine } : {}),
      distribution,
      specialRuleLines: c.specialRuleLines ?? [],
    });
  }
}

registerQuests(coreQuests.cards as readonly RawQuestCard[]);
registerQuests(wealdQuests.cards as readonly RawQuestCard[]);
registerQuests(wealdHigherQuests.cards as readonly RawQuestCard[]);
registerQuests(coveQuests.cards as readonly RawQuestCard[]);
registerQuests(coveHigherQuests.cards as readonly RawQuestCard[]);
registerQuests(warrensQuests.cards as readonly RawQuestCard[]);
registerQuests(warrensHigherQuests.cards as readonly RawQuestCard[]);

/** 选择窗口、战役概览与历史记录共用卡面名称。 */
export function conditionCardNames(text: string): string {
  return text
    .replace(/\bquirk:p\d+\b/g, (id) => lookupQuirkRule(id)?.name ?? "怪癖")
    .replace(/\bdisease:p\d+\b/g, (id) => lookupDiseaseRule(id)?.name ?? "疾病")
    .replace(/\bvirtue_affliction:p\d+\b/g, (id) => lookupResolveCardRule(id)?.name ?? "意志卡");
}

export function lookupQuirkRule(quirkId: string): QuirkRuleInfo | undefined {
  return quirkMap.get(quirkId);
}

export function lookupDiseaseRule(diseaseId: string): DiseaseRuleInfo | undefined {
  return diseaseMap.get(diseaseId);
}

export function lookupResolveCardRule(resolveCardId: string): ResolveCardRuleInfo | undefined {
  return resolveMap.get(resolveCardId);
}

export function lookupTrinketHalfRule(
  cardId: string,
  face: "upright" | "inverted",
): TrinketHalfRuleInfo | undefined {
  const card = trinketMap.get(cardId);
  if (!card) return undefined;
  const half = face === "inverted" && card.inverted_half ? card.inverted_half : card.upright_half;
  return {
    cardId: card.id,
    name: half.name,
    level: half.level,
    face,
    effectLines:
      half.name === "Dark Crown" || half.name === "Solar Crown"
        ? [
            [
              {
                type: "text",
                text:
                  (half.name === "Dark Crown" ? "光照 ≤ 3" : "光照 ≥ 3") +
                  " · " +
                  (face === "inverted"
                    ? "意志检定结果确定时，美德阈值 −2"
                    : half.name === "Dark Crown"
                      ? "自身压力 −9"
                      : "自身压力 −3"),
              },
            ],
          ]
        : trinketLines(card, face),
  };
}

export function lookupRoomRule(roomCardId: string): RoomRuleInfo | undefined {
  return roomMap.get(roomCardId);
}

export function lookupQuestRule(questCardId: string): QuestRuleInfo | undefined {
  return questMap.get(questCardId);
}
