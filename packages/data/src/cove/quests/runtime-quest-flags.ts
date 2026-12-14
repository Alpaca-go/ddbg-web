/** Unclean Waters 系列任务在表 A 对应语义 `blight`（腐蚀），层数与回合按卡面区分。 */
export type CoveUncleanWatersRule = {
  readonly effectKey: "blight";
  readonly stacks: number;
  readonly turns: number;
};

export const COVE_UNCLEAN_BY_QUEST: Readonly<Record<string, CoveUncleanWatersRule>> = {
  "quest:cove:p004": { effectKey: "blight", stacks: 2, turns: 3 },
  "quest:cove:p007": { effectKey: "blight", stacks: 3, turns: 3 },
  "quest:cove:p012": { effectKey: "blight", stacks: 3, turns: 4 },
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
