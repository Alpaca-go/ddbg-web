import { printSourceIcon } from "../../shared/print-icons";
import type { RawFile } from "../../shared/extract/raw";
import { WARRENS_QUEST_FRONT, WARRENS_QUEST_BACK, WARRENS_QUEST_TOKEN_HASH } from "./quest-cards";
import { warrensHigherQuestsSchema } from "./higher-quests";
import { matchesQuestCounts, parseWarrensQuestDistributionLines } from "./quest-cards.build";
import { warrensQuestDefinitions } from "./quest-definitions";
import { baitThemOutQuest } from "./p008-bait-them-out";

const RULES_ENTERED_PENDING = ["特殊规则已按 Kyries 续审稿录入；房间分布专属图标待印核"] as const;

const levelTwoTokenKinds = {
  ...WARRENS_QUEST_TOKEN_HASH,
  [printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p007:front:4")]: "empty",
  [printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p008:front:7")]: "curio",
  [printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p010:front:4")]: "dark",
} as const;

const levelTwoCountBadges = [
  printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p007:front:5"),
  printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p008:front:8"),
  printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p010:front:5"),
];

const levelTwoXp = {
  swineSkiverSlain: /^1 Xp\/ Swine Skiver (Slain|killed)\.$/,
  objectiveCleared: /^1 Xp\/ Objective Room cleared\.$/,
  roomsCleared: /^1 Xp\/ 2 Rooms cleared\.$/,
  lairCleared: /^1 Xp\/ Lair cleared$/,
};

const rows = [
  [6, 2, "Ringleaders", 12, null, "swineSkiverSlain", 1, []],
  [7, 2, "Carrion Infestation", 4, null, "objectiveCleared", 1, []],
  [8, 2, "Bait Them Out", 12, null, "swineSkiverSlain", 1, []],
  [9, 2, "Mapping the Sewers", 0, null, "roomsCleared", 2, []],
  [10, 2, "A New Breed", 8, null, "lairCleared", 1, []],
  [
    11,
    3,
    "Deep in the Warrens",
    0,
    { curio: 2, objective: 2, lair: 2, trap: 2 },
    "roomsCleared",
    2,
    RULES_ENTERED_PENDING,
  ],
  [
    12,
    3,
    "Alpha Swine",
    8,
    { dark: 2, curio: 1, lair: 3, trap: 2 },
    "lairCleared",
    1,
    RULES_ENTERED_PENDING,
  ],
  [
    13,
    3,
    "Foul Arsenal",
    12,
    { objective: 3, empty: 2, dark: 1, treasure: 1, trap: 1 },
    "objectiveCleared",
    1,
    RULES_ENTERED_PENDING,
  ],
  [
    14,
    3,
    "Infighting",
    8,
    { empty: 2, objective: 1, lair: 3, trap: 2 },
    "lairCleared",
    1,
    RULES_ENTERED_PENDING,
  ],
  [
    15,
    3,
    "Drums of Doom",
    8,
    { dark: 1, curio: 1, empty: 1, lair: 2, trap: 3 },
    "lairCleared",
    1,
    RULES_ENTERED_PENDING,
  ],
] as const;

/** 从印刷来源核对任务，接通的普通任务可进入同级地点池。 */
export function buildWarrensHigherQuests(raw: RawFile) {
  if (raw.category !== "quest" || raw.cards.length !== 15)
    throw new Error("需要完整 Warrens 任务来源");
  const cards = rows.map(([page, level, name, restPoints, counts, subject, per, pending]) => {
    const id = `quest:warrens:p${String(page).padStart(3, "0")}`;
    const matches = raw.cards.filter((card) => card.id === id);
    const source = matches[0];
    if (matches.length !== 1 || !source) throw new Error(`任务缺失或重复：${id}`);
    const front = source.faces.front,
      back = source.faces.back;
    const printedLines = front.lines.map((line) => line.text);
    const numeral = level === 2 ? "II" : "III";
    if (
      source.source_set !== "extension" ||
      source.copies !== 1 ||
      front.file !== WARRENS_QUEST_FRONT ||
      back?.file !== WARRENS_QUEST_BACK ||
      front.page !== page ||
      back.page !== page ||
      !printedLines.some(
        (line) =>
          line.includes(
            `{icon:${printSourceIcon("extension/warrens/raw/quest.json:quest:warrens:p001:front:1")}}`,
          ) && line.endsWith(` ${numeral}`),
      ) ||
      !back.lines.some((line) => line.text.endsWith(` ${numeral}`))
    )
      throw new Error(`任务来源或等级不符：${id}`);
    const titleOk =
      restPoints === 0
        ? printedLines.some((l) => l === `- ${name}`)
        : printedLines.some(
            (l) =>
              l.startsWith(`${restPoints} ${name}`) ||
              (l === String(restPoints) && printedLines.includes(name)),
          );
    if (!titleOk) throw new Error(`任务标题不匹配：${id}`);
    const start = printedLines.indexOf("SPECIAL RULES"),
      end = printedLines.indexOf("XP");
    if (end < 0) throw new Error(`任务 XP 节缺失：${id}`);
    const countsFromDefinition = warrensQuestDefinitions.find((quest) => quest.id === id)
      ?.distribution.counts;
    const normalizedCounts = counts
      ? Object.entries(counts).map(([kind, count]) => ({ kind, count }))
      : countsFromDefinition;
    if (!normalizedCounts) throw new Error(`缺少任务分布：${id}`);
    if (level === 2) {
      const xp = printedLines[end + 1] ?? "";
      const distributionLines = printedLines
        .slice(end + 2)
        .map((line) =>
          levelTwoCountBadges.reduce(
            (text, iconId) => text.replaceAll(`{icon:${iconId}}`, ""),
            line,
          ),
        );
      const actual = parseWarrensQuestDistributionLines(
        distributionLines,
        page,
        levelTwoTokenKinds,
      );
      if (!matchesQuestCounts(actual, normalizedCounts))
        throw new Error(`任务底栏分布与核准记录不符：${id}`);
      if (!levelTwoXp[subject].test(xp)) throw new Error(`任务 XP 行与核准记录不符：${id}`);
      if (
        page === 6 &&
        (start < 0 ||
          !/^Objective Room is always Room \{icon:[a-f0-9]+\} 9 \. Spawn a Swine Skiver \(LvL 3\) and a Large Carrion Eater there, plus a random monster of normal or small size to fill the Stances\. The Battle ends immediately once the Swine Skiver is killed\.$/.test(
            printedLines.slice(start + 1, end).join(" "),
          ))
      )
        throw new Error(`Ringleaders 的目标房、部署或胜利条件与印刷面不符：${id}`);
      if (page === 9 && start >= 0) throw new Error(`Mapping the Sewers 出现额外特殊规则：${id}`);
      if (
        page === 10 &&
        (start < 0 ||
          printedLines.slice(start + 1, end).join(" ") !==
            "Warrens Monsters are immune to Conditions.")
      )
        throw new Error(`A New Breed 的当地怪物免疫与印刷面不符：${id}`);
      if (page === 8) {
        const rules = printedLines.slice(start + 1, end).join(" ");
        const [two, three, none] = baitThemOutQuest.reinforcements;
        if (
          start < 0 ||
          !rules.startsWith(
            `Before entering the Dungeon, gain ${baitThemOutQuest.startingFood} additional `,
          ) ||
          !rules.includes(`${two.min}-${two.max} spawn ${two.count} additional monsters`) ||
          !rules.includes(`${three.min}-${three.max} spawn ${three.count} additional monsters`) ||
          none.count !== 0 ||
          !rules.endsWith(`${none.min}-${none.max} nothing.`)
        )
          throw new Error(`Bait Them Out 的开局食物或增援骰表与印刷面不符：${id}`);
      }
    }
    return {
      id,
      name,
      level,
      restPoints,
      source: { front: WARRENS_QUEST_FRONT, back: WARRENS_QUEST_BACK, page },
      specialRuleLines: start < 0 || end <= start ? [] : printedLines.slice(start + 1, end),
      distribution: {
        counts: normalizedCounts,
        randomSlots: 0 as const,
      },
      xp: { subject, per, cap: 3 as const },
      pendingConfirmation: [...pending],
      rulesVerified: pending.length === 0,
      runtimeReady: level === 2,
    };
  });
  return warrensHigherQuestsSchema.parse({ schema: "ddbg-warrens-higher-quests-v1", cards });
}
