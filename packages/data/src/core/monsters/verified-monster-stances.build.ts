import { z } from "zod";
import { monsterStanceGroupsSchema } from "../../shared/monster-stance";
import type { NormalizedMonsterMediumCard } from "../../shared/schema";

const entrySchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  pages: z.array(z.int().positive()).min(1),
  stanceGroups: monsterStanceGroupsSchema,
});

// 首批六条：Kyries 2026-10-09；新增八张中型卡：2026-10-12 两批批准。
// docs/reviews/monster-stance-review-2026-10-09.md §3–4、§7。
// 页码均为当前版核心盒 monsters_medium_FRONT.pdf，不跨同名 / 等级推断。
export const verifiedMonsterStances = z.array(entrySchema).parse([
  // 2026-11-02 九种最暗普通怪字段逐卡确认；不解除生产几何停点。
  {
    id: "monster_medium:p063",
    name: "Ascended Brawler",
    level: 3,
    pages: [63, 64, 65],
    stanceGroups: [
      { stances: ["aggressive", "defensive"], skill: 1 },
      { stances: ["ranged", "support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p066",
    name: "Ascended Witch",
    level: 3,
    pages: [66, 67, 68],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 7, skill: 2 },
          { min: 8, max: 10, skill: 3 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p069",
    name: "Rapturous Cultist",
    level: 3,
    pages: [69, 70, 71],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 6, skill: 1 },
          { min: 7, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p072",
    name: "Cultist Priest",
    level: 3,
    pages: [72, 73, 74],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 6, skill: 1 },
          { min: 7, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p075",
    name: "Malignant Growth",
    level: 3,
    pages: [75, 76, 77],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p078",
    name: "Flesh Hound",
    level: 3,
    pages: [78, 79],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 3 },
        ],
      },
      { stances: ["support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p080",
    name: "Polyp",
    level: 3,
    pages: [80, 81, 82],
    stanceGroups: [
      { stances: ["aggressive"], skill: 2 },
      {
        stances: ["defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 3 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p083",
    name: "Antibody",
    level: 3,
    pages: [83, 84, 85],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p086",
    name: "Defensive Growth",
    level: 3,
    pages: [86, 87, 88],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 6, skill: 2 },
          { min: 7, max: 10, skill: 3 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p016",
    name: "Bone Bearer",
    level: 3,
    pages: [16, 17],
    stanceGroups: [
      { stances: ["aggressive"], skill: 2 },
      {
        stances: ["defensive"],
        rollTable: [
          { min: 1, max: 4, skill: 2 },
          { min: 5, max: 7, skill: 1 },
          { min: 8, max: 10, skill: 3 },
        ],
      },
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 6, skill: 1 },
          { min: 7, max: 10, skill: 3 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p001",
    name: "Bone Soldier",
    level: 1,
    pages: [1, 2, 3],
    stanceGroups: [
      { stances: ["aggressive", "defensive", "ranged"], skill: 1 },
      { stances: ["support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p004",
    name: "Bone Courtier",
    level: 1,
    pages: [4, 5, 6],
    stanceGroups: [
      { stances: ["aggressive"], skill: 2 },
      {
        stances: ["defensive"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
      { stances: ["ranged", "support"], skill: 1 },
    ],
  },
  {
    id: "monster_medium:p007",
    name: "Bone Arbalist",
    level: 1,
    pages: [7, 8, 9],
    stanceGroups: [
      { stances: ["aggressive", "defensive"], skill: 2 },
      { stances: ["ranged", "support"], skill: 1 },
    ],
  },
  {
    id: "monster_medium:p010",
    name: "Bone Defender",
    level: 1,
    pages: [10, 11],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive"],
        rollTable: [
          { min: 1, max: 5, skill: 2 },
          { min: 6, max: 10, skill: 1 },
        ],
      },
      { stances: ["ranged", "support"], skill: 3 },
    ],
  },
  {
    id: "monster_medium:p040",
    name: "Bone Rabble",
    level: 1,
    pages: [40, 41, 42],
    stanceGroups: [
      { stances: ["aggressive", "defensive", "ranged"], skill: 1 },
      { stances: ["support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p021",
    name: "Cultist Acolyte",
    level: 1,
    pages: [21, 22, 23],
    stanceGroups: [
      {
        stances: ["aggressive"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 3 },
        ],
      },
      {
        stances: ["defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 4, skill: 1 },
          { min: 5, max: 7, skill: 2 },
          { min: 8, max: 10, skill: 3 },
        ],
      },
    ],
  },
  // Kyries 2026-10-12 部分批准，见 docs/reviews/monster-battle-review-2026-10-12.md。
  {
    id: "monster_medium:p027",
    name: "Brigand Fusilier",
    level: 1,
    pages: [27, 28, 29],
    stanceGroups: [
      { stances: ["aggressive"], skill: 2 },
      { stances: ["defensive", "ranged", "support"], skill: 1 },
    ],
  },
  {
    id: "monster_medium:p031",
    name: "Maggot",
    level: 1,
    pages: [31, 32, 33],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p043",
    name: "Madman",
    level: 1,
    pages: [43, 44, 45],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p046",
    name: "Pliskin",
    level: 1,
    pages: [46, 47, 48],
    stanceGroups: [
      { stances: ["aggressive", "defensive"], skill: 2 },
      { stances: ["ranged", "support"], skill: 1 },
    ],
  },
  // Kyries 2026-10-12 再审批准的四条修正版。
  {
    id: "monster_medium:p018",
    name: "Cultist Brawler",
    level: 1,
    pages: [18, 19, 20],
    stanceGroups: [
      { stances: ["aggressive", "defensive"], skill: 1 },
      { stances: ["ranged", "support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p024",
    name: "Brigand Cutthroat",
    level: 1,
    pages: [24, 25, 26],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive"],
        rollTable: [
          { min: 1, max: 4, skill: 2 },
          { min: 5, max: 10, skill: 1 },
        ],
      },
      { stances: ["ranged"], skill: 1 },
      { stances: ["support"], skill: 3 },
    ],
  },
  {
    id: "monster_medium:p034",
    name: "Webber",
    level: 1,
    pages: [34, 35, 36],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p037",
    name: "Spitter",
    level: 1,
    pages: [37, 38, 39],
    stanceGroups: [
      { stances: ["aggressive", "defensive"], skill: 2 },
      { stances: ["ranged", "support"], skill: 1 },
    ],
  },
  // 限定M13–15，不扩展其他II级或大型参考卡。
  {
    id: "monster_medium:p013",
    name: "Bone Spearman",
    level: 2,
    pages: [13, 14, 15],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive"],
        rollTable: [
          { min: 1, max: 5, skill: 2 },
          { min: 6, max: 10, skill: 1 },
        ],
      },
      { stances: ["ranged", "support"], skill: 1 },
    ],
  },
  {
    id: "monster_medium:p050",
    name: "Gargoyle",
    level: 2,
    pages: [50, 51, 52],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged"],
        rollTable: [
          { min: 1, max: 6, skill: 1 },
          { min: 7, max: 10, skill: 2 },
        ],
      },
      { stances: ["support"], skill: 2 },
    ],
  },
  {
    id: "monster_medium:p053",
    name: "Rattler",
    level: 2,
    pages: [53, 54, 55],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged"],
        rollTable: [
          { min: 1, max: 5, skill: 2 },
          { min: 6, max: 10, skill: 1 },
        ],
      },
      {
        stances: ["support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 3 },
        ],
      },
    ],
  },
  // C-012：当前版 FRONT p089，四姿态共用完整 d10 表。
  {
    id: "monster_medium:p089",
    name: "Necromancer",
    level: 1,
    pages: [89],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 6, skill: 2 },
          { min: 7, max: 10, skill: 3 },
        ],
      },
    ],
  },
  // C-019：当前版 FRONT p090 独立核图，四姿态完整 d10 表。
  {
    id: "monster_medium:p090",
    name: "Necromancer",
    level: 2,
    pages: [90],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 6, skill: 2 },
          { min: 7, max: 10, skill: 3 },
        ],
      },
    ],
  },
  // 当前版 FRONT p091 独立核图：III 级四姿态完整 d10 表。
  {
    id: "monster_medium:p091",
    name: "Necromancer",
    level: 3,
    pages: [91],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 6, skill: 2 },
          { min: 7, max: 10, skill: 3 },
        ],
      },
    ],
  },
  // Collector I 四姿态共用右侧选招表。
  {
    id: "monster_medium:p092",
    name: "The Collector",
    level: 1,
    pages: [92],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  // Ruins Boss II/III 与 Collected：逐页完整核图。
  {
    id: "monster_medium:p093",
    name: "The Collector",
    level: 2,
    pages: [93],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p094",
    name: "The Collector",
    level: 3,
    pages: [94],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:p095",
    name: "Collected Highwayman",
    level: 1,
    pages: [95],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p096",
    name: "Collected Highwayman",
    level: 2,
    pages: [96],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p097",
    name: "Collected Highwayman",
    level: 3,
    pages: [97],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p098",
    name: "Collected Man-at-Arms",
    level: 1,
    pages: [98],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p099",
    name: "Collected Man-at-Arms",
    level: 2,
    pages: [99],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p100",
    name: "Collected Man-at-Arms",
    level: 3,
    pages: [100],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p101",
    name: "Collected Vestal",
    level: 1,
    pages: [101],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p102",
    name: "Collected Vestal",
    level: 2,
    pages: [102],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  {
    id: "monster_medium:p103",
    name: "Collected Vestal",
    level: 3,
    pages: [103],
    stanceGroups: [{ stances: ["aggressive", "defensive", "ranged", "support"], skill: 1 }],
  },
  // Ancestor 1 · FRONT p105；四姿态 footer 1–3 / 4–10 → slot 1–2（slot 3 Time Heals All 走 boss_ability:p034，不进骰表）。
  {
    id: "monster_medium:p105",
    name: "Ancestor 1",
    level: 3,
    pages: [105],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 10, skill: 2 },
        ],
      },
    ],
  },
  // Perfect Reflection · FRONT p106–108；四姿态 1–5 / 6–10 → slot 1–2。
  {
    id: "monster_medium:p106",
    name: "Perfect Reflection",
    level: 3,
    pages: [106, 107, 108],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  // Imperfect Reflection · FRONT p109–111；四姿态 1–5 / 6–10 → slot 1–2。
  {
    id: "monster_medium:p109",
    name: "Imperfect Reflection",
    level: 3,
    pages: [109, 110, 111],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  // Brigand Raider · FRONT p056–58。进攻+防御 1–7→技能2、8–10→技能1；远程 1–5→2、6–10→1；支援固定技能3。
  {
    id: "monster_medium:p056",
    name: "Brigand Raider",
    level: 3,
    pages: [56, 57, 58],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive"],
        rollTable: [
          { min: 1, max: 7, skill: 2 },
          { min: 8, max: 10, skill: 1 },
        ],
      },
      {
        stances: ["ranged"],
        rollTable: [
          { min: 1, max: 5, skill: 2 },
          { min: 6, max: 10, skill: 1 },
        ],
      },
      { stances: ["support"], skill: 3 },
    ],
  },
  // Brigand Hunter · FRONT p059–61。进攻固定技能2；防御/远程/支援固定技能1。
  {
    id: "monster_medium:p059",
    name: "Brigand Hunter",
    level: 3,
    pages: [59, 60, 61],
    stanceGroups: [
      { stances: ["aggressive"], skill: 2 },
      { stances: ["defensive", "ranged", "support"], skill: 1 },
    ],
  },
  // White Cell Stalk 与两张 ADD_014 补印牌各按自己的卡号记录。
  {
    id: "monster_medium:p104",
    name: "White Cell Stalk",
    level: 3,
    pages: [104],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 7, skill: 2 },
          { min: 8, max: 10, skill: 3 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:ADD_014:p001",
    name: "Perfect Reflection",
    level: 3,
    pages: [1, 2],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
  {
    id: "monster_medium:ADD_014:p003",
    name: "Imperfect Reflection",
    level: 3,
    pages: [3, 4],
    stanceGroups: [
      {
        stances: ["aggressive", "defensive", "ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  },
]);

/** 仅生成管线加载获批映射；结构验证不替代人工批准。 */
export function attachVerifiedMonsterStances(
  cards: readonly NormalizedMonsterMediumCard[],
  entries: unknown = verifiedMonsterStances,
): NormalizedMonsterMediumCard[] {
  const approved = z.array(entrySchema).parse(entries);
  const seen = new Set<string>();
  for (const entry of approved) {
    if (seen.has(entry.id)) throw new Error(`重复的姿态映射 id：${entry.id}`);
    seen.add(entry.id);
    const matches = cards.filter((card) => card.id === entry.id);
    if (matches.length !== 1) throw new Error(`姿态映射 id 必须唯一存在：${entry.id}`);
    const card = matches[0]!;
    if (!("skills" in card)) throw new Error(`姿态映射不能用于大型参考卡：${entry.id}`);
    if (
      card.name !== entry.name ||
      card.level !== entry.level ||
      JSON.stringify(card.pages) !== JSON.stringify(entry.pages)
    )
      throw new Error(`姿态映射的卡名 / 等级 / 页码不符：${entry.id}`);
    if (
      card.stanceGroups !== undefined &&
      JSON.stringify(card.stanceGroups) !== JSON.stringify(entry.stanceGroups)
    )
      throw new Error(`姿态映射与既有分组冲突：${entry.id}`);
    for (const group of entry.stanceGroups) {
      const refs =
        "skill" in group
          ? group.skill === null
            ? []
            : [group.skill]
          : "rollTable" in group
            ? group.rollTable.map((row) => row.skill)
            : [];
      for (const slot of refs) {
        if (card.skills.filter((skill) => skill.slot === slot).length !== 1)
          throw new Error(`姿态映射引用的技能必须唯一存在：${entry.id}#${slot}`);
      }
    }
  }
  const byId = new Map(approved.map((entry) => [entry.id, entry.stanceGroups]));
  return cards.map((card) => {
    const stanceGroups = byId.get(card.id);
    return stanceGroups && "skills" in card ? { ...card, stanceGroups } : card;
  });
}
