import { printIcon } from "../../shared/print-icons";
/** Kyries 2026-12-01：腐蚀图标分键，不合并（印刷审定 hash，非 printSourceIcon 合并键）。 */
export const COVE_CORROSION_C491 = printIcon("blight", 1086);
export const COVE_CORROSION_6A5A = printIcon("blight", 1085);

export type CoveUncleanWatersRule = {
  readonly iconHash: string;
  readonly stacks: number;
  readonly turns: number;
};

export const COVE_UNCLEAN_BY_QUEST: Readonly<Record<string, CoveUncleanWatersRule>> = {
  "quest:cove:p004": { iconHash: COVE_CORROSION_C491, stacks: 2, turns: 3 },
  "quest:cove:p007": { iconHash: COVE_CORROSION_6A5A, stacks: 3, turns: 3 },
  "quest:cove:p012": { iconHash: COVE_CORROSION_C491, stacks: 3, turns: 4 },
};

/** 进入目标房随机抽旁置牌，遭遇结束后放回旁置（p001、p005、p014 共用）。 */
export const COVE_RETURN_SET_ASIDE_QUEST_IDS = [
  "quest:cove:p001",
  "quest:cove:p005",
  "quest:cove:p014",
] as const;

/** 清理后从旁置池摘掉（p009、p013）。 */
export const COVE_CONSUME_SET_ASIDE_ON_CLEAR_IDS = ["quest:cove:p009", "quest:cove:p013"] as const;

export const COVE_CURIO_ALWAYS_GUARDED_IDS = [
  "quest:cove:p002",
  "quest:cove:p006",
  "quest:cove:p010",
  "quest:cove:p011",
] as const;

export const COVE_CURIO_NEGATIVE_ONLY_IDS = ["quest:cove:p010", "quest:cove:p011"] as const;

export const COVE_OBJECTIVE_COVE_MONSTERS_ONLY_IDS = [
  "quest:cove:p009",
  "quest:cove:p013",
] as const;
