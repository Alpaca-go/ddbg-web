import type { RawFile } from "../../shared/extract/raw";
import { renderSemanticLines } from "../../shared/icons";
import { basicQuests } from "../../shared/quests/basic-quests";
import { questCardsSchema } from "./quest-cards";
import { roomDistributionSchema, type RoomDistribution } from "../../shared/quests/dungeon-layout";

const CORE_QUEST_DISTRIBUTIONS: Readonly<Record<string, RoomDistribution>> = {
  "quest:p001": {
    questId: "quest:p001",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p1",
    counts: [
      {
        kind: "empty",
        count: 2,
      },
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "lair",
        count: 2,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p002": {
    questId: "quest:p002",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p2",
    counts: [
      {
        kind: "empty",
        count: 2,
      },
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p003": {
    questId: "quest:p003",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p3",
    counts: [
      {
        kind: "empty",
        count: 1,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "lair",
        count: 2,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p004": {
    questId: "quest:p004",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p4",
    counts: [
      {
        kind: "objective",
        count: 3,
      },
      {
        kind: "empty",
        count: 1,
      },
      {
        kind: "curio",
        count: 1,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "lair",
        count: 1,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p005": {
    questId: "quest:p005",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p5",
    counts: [
      {
        kind: "empty",
        count: 2,
      },
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 3,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p006": {
    questId: "quest:p006",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p6",
    counts: [
      {
        kind: "objective",
        count: 3,
      },
      {
        kind: "dark",
        count: 2,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "lair",
        count: 1,
      },
    ],
  },
  "quest:p007": {
    questId: "quest:p007",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p7",
    counts: [
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "treasure",
        count: 2,
      },
      {
        kind: "lair",
        count: 2,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p008": {
    questId: "quest:p008",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p8",
    counts: [
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p009": {
    questId: "quest:p009",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p9",
    counts: [
      {
        kind: "objective",
        count: 3,
      },
      {
        kind: "empty",
        count: 2,
      },
      {
        kind: "curio",
        count: 1,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p010": {
    questId: "quest:p010",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p10",
    counts: [
      {
        kind: "objective",
        count: 3,
      },
      {
        kind: "dark",
        count: 2,
      },
      {
        kind: "curio",
        count: 1,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p011": {
    questId: "quest:p011",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p11",
    counts: [
      {
        kind: "dark",
        count: 3,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "lair",
        count: 2,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p012": {
    questId: "quest:p012",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p12",
    counts: [
      {
        kind: "empty",
        count: 3,
      },
    ],
    randomizeNonObjective: 5,
  },
  "quest:p013": {
    questId: "quest:p013",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p13",
    counts: [
      {
        kind: "objective",
        count: 3,
      },
      {
        kind: "empty",
        count: 1,
      },
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 1,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p014": {
    questId: "quest:p014",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p14",
    counts: [
      {
        kind: "empty",
        count: 1,
      },
      {
        kind: "dark",
        count: 1,
      },
      {
        kind: "curio",
        count: 2,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "lair",
        count: 2,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
  "quest:p015": {
    questId: "quest:p015",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p15",
    counts: [
      {
        kind: "dark",
        count: 2,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 2,
      },
    ],
  },
  "quest:p016": {
    questId: "quest:p016",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p16",
    counts: [
      {
        kind: "objective",
        count: 1,
      },
      {
        kind: "empty",
        count: 3,
      },
      {
        kind: "dark",
        count: 3,
      },
      {
        kind: "curio",
        count: 3,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 3,
      },
    ],
  },
  "quest:p017": {
    questId: "quest:p017",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p17",
    counts: [
      {
        kind: "objective",
        count: 1,
      },
      {
        kind: "empty",
        count: 3,
      },
      {
        kind: "dark",
        count: 3,
      },
      {
        kind: "curio",
        count: 3,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 3,
      },
    ],
  },
  "quest:p018": {
    questId: "quest:p018",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p18",
    counts: [
      {
        kind: "objective",
        count: 1,
      },
      {
        kind: "empty",
        count: 3,
      },
      {
        kind: "dark",
        count: 3,
      },
      {
        kind: "curio",
        count: 3,
      },
      {
        kind: "lair",
        count: 3,
      },
      {
        kind: "trap",
        count: 3,
      },
    ],
  },
  "quest:p019": {
    questId: "quest:p019",
    source: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf p19",
    counts: [
      {
        kind: "objective",
        count: 1,
      },
      {
        kind: "empty",
        count: 1,
      },
      {
        kind: "dark",
        count: 2,
      },
      {
        kind: "curio",
        count: 1,
      },
      {
        kind: "treasure",
        count: 1,
      },
      {
        kind: "lair",
        count: 1,
      },
      {
        kind: "trap",
        count: 1,
      },
    ],
  },
};

/** QUEST：休息点与既有出征定义交叉核对，图标仍保留原始占位。 */
export function buildQuestCards(raw: RawFile) {
  if (raw.category !== "quest" || raw.cards.length !== 19) throw new Error("需要完整核心盒任务卡");
  return questCardsSchema.parse({
    schema: "ddbg-quest-cards-v1",
    cards: [...raw.cards]
      .sort((a, b) => a.faces.front.page - b.faces.front.page)
      .map((card) => {
        const front = card.faces.front,
          back = card.faces.back;
        const lines = front.lines.map((l) => l.text);
        const titleIndex = lines.findIndex((l) => /^\d+(?:\s|$)/.test(l));
        const title = lines[titleIndex]?.match(/^(\d+)\s*(.*)$/);
        const name = title?.[2] || lines[titleIndex + 1];
        const restPoints = Number(title?.[1]);
        const roman = lines[0]?.match(/\} (III|II|I)(?: |$)/)?.[1];
        const level = roman ? { I: 1, II: 2, III: 3 }[roman] : null;
        const existing = basicQuests.find((q) => q.id === card.id);
        const expectedName = existing?.name.replace(/ (III|II|I)$/, "");
        if (
          !existing ||
          name !== expectedName ||
          restPoints !== existing.restPoints ||
          (front.page !== 19 && level !== existing.level) ||
          (front.page === 19 && level !== null) ||
          card.source_set !== "base" ||
          card.copies !== 1 ||
          !back ||
          back.page !== front.page
        )
          throw new Error(`任务卡名称/休息点/等级/来源漂移：${card.id}`);
        const start = lines.indexOf("SPECIAL RULES"),
          end = lines.indexOf("XP");
        return {
          id: card.id,
          name,
          level,
          restPoints,
          printedLines: renderSemanticLines(lines),
          specialRuleLines: start < 0 ? [] : renderSemanticLines(lines.slice(start + 1, end)),
          distribution: roomDistributionSchema.parse(CORE_QUEST_DISTRIBUTIONS[card.id]),
          source: { front: front.file, back: back.file, page: front.page },
        };
      }),
  });
}
