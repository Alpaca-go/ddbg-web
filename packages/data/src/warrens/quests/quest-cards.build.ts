import type { RawFile } from "../../shared/extract/raw";
import { renderSemanticLines } from "../../shared/icons";
import {
  hasQuestLevelLine,
  lineHasRoomTokenIcon,
  parseQuestDistributionFooterLines,
  renderQuestSemanticText,
} from "../../shared/quests/quest-footer-icons";
const porkChop = {
  questId: "quest:warrens:p001",
  source: "DD_EN_WARRENS_CARDS_70_120_quests_FRONT.pdf p1",
  counts: [
    { kind: "empty", count: 1 },
    { kind: "dark", count: 2 },
    { kind: "lair", count: 3 },
    { kind: "treasure", count: 1 },
    { kind: "trap", count: 1 },
  ],
};
const exploreTheSewers = {
  questId: "quest:warrens:p002",
  source: "DD_EN_WARRENS_CARDS_70_120_quests_FRONT.pdf p2",
  counts: [
    { kind: "empty", count: 2 },
    { kind: "dark", count: 1 },
    { kind: "curio", count: 2 },
    { kind: "lair", count: 1 },
    { kind: "treasure", count: 1 },
    { kind: "trap", count: 1 },
  ],
};
const familyTrinkets = {
  questId: "quest:warrens:p003",
  source: "DD_EN_WARRENS_CARDS_70_120_quests_FRONT.pdf p3",
  counts: [
    { kind: "empty", count: 1 },
    { kind: "dark", count: 1 },
    { kind: "curio", count: 2 },
    { kind: "lair", count: 3 },
    { kind: "trap", count: 1 },
  ],
};
const wormSquash = {
  questId: "quest:warrens:p004",
  source: "DD_EN_WARRENS_CARDS_70_120_quests_FRONT.pdf p4",
  counts: [
    { kind: "objective", count: 3 },
    { kind: "dark", count: 1 },
    { kind: "treasure", count: 1 },
    { kind: "trap", count: 3 },
  ],
};
const disarmThem = {
  questId: "quest:warrens:p005",
  source: "DD_EN_WARRENS_CARDS_70_120_quests_FRONT.pdf p5",
  counts: [
    { kind: "objective", count: 3 },
    { kind: "dark", count: 1 },
    { kind: "treasure", count: 1 },
    { kind: "trap", count: 3 },
  ],
};
import { roomDistributionSchema, type RoomDistribution } from "../../shared/quests/dungeon-layout";
import { familyTrinketsQuest } from "./p003-family-trinkets";
import { wormSquashQuest } from "./p004-worm-squash";
import { disarmThemQuest } from "./p005-disarm-them";
import { WARRENS_MONSTER_PROFILES } from "../monsters/monster-profiles";
export function matchesQuestCounts(
  actual: readonly { kind: string; count: number }[],
  expected: readonly { kind: string; count: number }[],
) {
  return (
    actual.length === expected.length &&
    expected.every((e) => actual.some((a) => a.kind === e.kind && a.count === e.count))
  );
}
import {
  WARRENS_QUEST_BACK,
  WARRENS_QUEST_FRONT,
  warrensQuestCardsSchema,
  type WarrensQuestCards,
} from "./quest-cards";

function parseTitle(lines: readonly string[]) {
  if (!hasQuestLevelLine(lines, "I")) throw new Error("缺少正面等级行");
  const beforeXp = (() => {
    const xp = lines.indexOf("XP");
    return xp < 0 ? lines : lines.slice(0, xp);
  })();
  const dash = beforeXp.find((l) => l.startsWith("- "));
  if (dash) return { restPoints: 0, name: dash.slice(2).trim() };
  const combined = beforeXp.find((l) => /^\d+\s+\S/.test(l) && !/^1 Xp/i.test(l));
  if (combined) {
    const m = combined.match(/^(\d+)\s*(.*)$/);
    if (!m) throw new Error("正面休息点或名称漂移");
    return { restPoints: Number(m[1]), name: m[2]!.trim() };
  }
  const restOnly = beforeXp.findIndex(
    (l, i) => /^\d+$/.test(l) && beforeXp[i + 1] && !beforeXp[i + 1]!.startsWith("{"),
  );
  if (restOnly >= 0) {
    return { restPoints: Number(beforeXp[restOnly]), name: beforeXp[restOnly + 1]!.trim() };
  }
  throw new Error("缺少正面标题行");
}

/** 自底栏行经表 B → 表 A 抽取各房间代币数量；灰色角标自动跳过。 */
export function parseWarrensQuestDistributionLines(lines: readonly string[]) {
  return parseQuestDistributionFooterLines(lines);
}

const LEVEL_ONE_REGISTRY: readonly {
  readonly id: string;
  readonly name: string;
  readonly restPoints: number;
  readonly distribution: RoomDistribution;
}[] = [
  {
    id: "quest:warrens:p001",
    name: "Pork Chop",
    restPoints: 8,
    distribution: roomDistributionSchema.parse(porkChop),
  },
  {
    id: "quest:warrens:p002",
    name: "Explore the Sewers",
    restPoints: 0,
    distribution: roomDistributionSchema.parse(exploreTheSewers),
  },
  {
    id: "quest:warrens:p003",
    name: "Family Trinkets",
    restPoints: 0,
    distribution: roomDistributionSchema.parse(familyTrinkets),
  },
  {
    id: "quest:warrens:p004",
    name: "Worm Squash",
    restPoints: 12,
    distribution: roomDistributionSchema.parse(wormSquash),
  },
  {
    id: "quest:warrens:p005",
    name: "Disarm Them",
    restPoints: 12,
    distribution: roomDistributionSchema.parse(disarmThem),
  },
];

export function buildWarrensLevelOneQuestCards(raw: RawFile): WarrensQuestCards {
  if (raw.category !== "quest" || raw.cards.length !== 15)
    throw new Error("需要完整 Warrens 任务 raw");
  if (LEVEL_ONE_REGISTRY.length !== 5) throw new Error("I 级登记表缺失");
  const verifiedXpByPage: Readonly<Record<number, string | undefined>> = {
    1: "1 Xp/ Lair cleared.",
    2: "1 Xp/ 2 Rooms cleared.",
  };
  const pendingByPage: Record<number, readonly string[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };
  const cards = [...raw.cards]
    .filter((card) => card.faces.front.page <= 5)
    .sort((a, b) => a.faces.front.page - b.faces.front.page)
    .map((card) => {
      const front = card.faces.front,
        back = card.faces.back;
      const lines = front.lines.map((l) => l.text);
      const backLines = back?.lines.map((l) => l.text) ?? [];
      if (
        card.source_set !== "extension" ||
        card.copies !== 1 ||
        front.file !== WARRENS_QUEST_FRONT ||
        back?.file !== WARRENS_QUEST_BACK ||
        back?.page !== front.page ||
        !backLines[0]?.startsWith("Quest ") ||
        !hasQuestLevelLine(backLines.slice(0, 1), "I")
      )
        throw new Error(`任务来源或背面等级不符：${card.id}`);
      const { name, restPoints } = parseTitle(lines);
      const quest = LEVEL_ONE_REGISTRY.find((q) => q.id === card.id);
      if (!quest || quest.name !== name || quest.restPoints !== restPoints)
        throw new Error(`任务与登记表漂移：${card.id}`);
      const start = lines.indexOf("SPECIAL RULES"),
        end = lines.indexOf("XP");
      const specialRuleLines = start < 0 || end < 0 ? [] : lines.slice(start + 1, end);
      const verifiedXp = verifiedXpByPage[front.page];
      if (verifiedXp !== undefined && (start !== -1 || end === -1 || lines[end + 1] !== verifiedXp))
        throw new Error(`已核准的 Warrens 任务规则或 XP 行与印刷面不符：${card.id}`);
      if (card.id === familyTrinketsQuest.id) {
        const { trinketLevel, maxReturnedTrinkets } = familyTrinketsQuest;
        const rules = specialRuleLines.join(" ");
        if (
          !rules.includes(`contains a Level ${trinketLevel} Trinket`) ||
          !rules.includes(`level ${trinketLevel} acquired in the dungeon`) ||
          !rules.includes(`maximum of ${maxReturnedTrinkets} trinkets`) ||
          lines[end + 1] !== `1 Xp/ LvL ${trinketLevel} Trinket returned.`
        )
          throw new Error(`Family Trinkets 的饰品等级、交还上限或 XP 与印刷面不符：${card.id}`);
      }
      if (card.id === wormSquashQuest.id || card.id === disarmThemQuest.id) {
        const objectiveQuest = card.id === wormSquashQuest.id ? wormSquashQuest : disarmThemQuest;
        const roomNumber = Number(objectiveQuest.setAsideRoomCardId.split(":").at(-1));
        if (
          renderQuestSemanticText(specialRuleLines[0] ?? "") !==
          `Objective Room is always Room {location} ${roomNumber} .`
        )
          throw new Error(`目标房间号与印刷面不符：${card.id}`);
      }
      if (card.id === disarmThemQuest.id) {
        if (
          specialRuleLines.length !== 2 ||
          renderQuestSemanticText(specialRuleLines[1] ?? "") !==
            "Spawn only {location} Monsters there." ||
          lines[end + 1] !== "1 Xp/ Objective Room Cleared."
        )
          throw new Error(`Disarm Them 的地点怪物限制或 XP 与印刷面不符：${card.id}`);
      }
      if (card.id === wormSquashQuest.id) {
        const { cardId, level } = wormSquashQuest.objectiveMonster;
        const profile = WARRENS_MONSTER_PROFILES.find((entry) => entry.cardId === cardId);
        if (
          !profile ||
          profile.level !== level ||
          specialRuleLines.slice(1).join(" ") !==
            `Spawn a ${profile.name} (LvL ${level}) when starting a battle there.` ||
          lines[end + 1] !== `1 Xp/ ${profile.name} slain.`
        )
          throw new Error(`Worm Squash 的目标怪物或击杀 XP 与印刷面不符：${card.id}`);
      }
      const distLines = lines.filter((l) => lineHasRoomTokenIcon(l));
      const parsedCounts = parseWarrensQuestDistributionLines(distLines);
      if (!matchesQuestCounts(parsedCounts, quest.distribution.counts))
        throw new Error(`卡底分布与登记不一致：${card.id}`);
      const pendingConfirmation = pendingByPage[front.page] ?? ["Warrens 任务规则待印核"];
      return {
        id: card.id,
        name,
        level: 1 as const,
        restPoints,
        printedLines: renderSemanticLines(lines),
        specialRuleLines: renderSemanticLines(specialRuleLines),
        distribution: quest.distribution,
        source: { front: WARRENS_QUEST_FRONT, back: WARRENS_QUEST_BACK, page: front.page },
        rulesVerified: pendingConfirmation.length === 0,
        pendingConfirmation,
      };
    });
  if (cards.length !== 5) throw new Error("I 级五张筛选失败");
  return warrensQuestCardsSchema.parse({
    schema: "ddbg-warrens-quest-cards-v1",
    scope: "level_one_normal",
    cards,
  });
}
