import { printIcon, printSourceIcon } from "../../shared/print-icons";

const WEALD_OBJECTIVE = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:5");
const WEALD_EMPTY = printIcon("decor", 167);
const WEALD_DARK = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:7");
const WEALD_DARK_OVERLAP = printSourceIcon(
  "extension/weald/raw/quest.json:quest:weald:p002:front:6",
);
const WEALD_CURIO = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:8");
const WEALD_CURIO_OVERLAP = printSourceIcon(
  "extension/weald/raw/quest.json:quest:weald:p005:front:6",
);
const WEALD_TRAP = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p001:front:9");
const WEALD_LAIR = printSourceIcon("extension/weald/raw/quest.json:quest:weald:p003:front:10");
const CORE_LAIR = printIcon("unreviewed", 798);

export const legacyWealdDistributionSourceTable: Readonly<Record<string, string>> = {
  "quest:weald:p001": `DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p1; R-240–R-246; ${WEALD_OBJECTIVE}→objective, ${WEALD_EMPTY} empty, ${WEALD_DARK} dark, ${WEALD_CURIO} curio, ${WEALD_TRAP} trap; Kyries 2026-11-13`,
  "quest:weald:p002": `DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p2; R-240–R-247; ${WEALD_DARK_OVERLAP} 重叠→dark; a2e7 角标; Kyries 2026-11-13`,
  "quest:weald:p003": `DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p3; R-240–R-245; ${WEALD_LAIR}→lair（R-249，不与核心 ${CORE_LAIR} 合并）; Kyries 2026-11-13`,
  "quest:weald:p004": `DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p4; R-240–R-241、R-248; ${WEALD_LAIR}→lair; 无 objective 代币; Kyries 2026-11-13`,
  "quest:weald:p005": `DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p5; R-240–R-242; ${WEALD_CURIO_OVERLAP} 重叠→curio; ${WEALD_LAIR}→lair; Kyries 2026-11-13`,
  "quest:weald:p006": "Weald QUEST FRONT p6 / R-265",
  "quest:weald:p007": "Weald QUEST FRONT p7 / R-264",
  "quest:weald:p008": "Weald QUEST FRONT p8 / R-265",
  "quest:weald:p009": "Weald QUEST FRONT p9 / R-265",
  "quest:weald:p010": "Weald QUEST FRONT p10 / R-264",
  "quest:weald:p011": "Weald QUEST FRONT p11 / R-264",
  "quest:weald:p012": "Weald QUEST FRONT p12 / R-265",
  "quest:weald:p013": "Weald QUEST FRONT p13 / R-265",
  "quest:weald:p014": "Weald QUEST FRONT p14 / R-265",
  "quest:weald:p015": "Weald QUEST FRONT p15 / R-264",
};
