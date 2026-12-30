import type { QuestStart } from "../../../../data/src/shared/quest-save";
import type { CommandHistory } from "../core/command";

// 旧档缺失版本标记时只有原日志使用旧行为。新档的当前规则名由 buildSaveHeader 显式写入。
export function historicalQuestStart(start: QuestStart, count: number): QuestStart {
  const all = () => ({ legacyCommandCount: count });
  return {
    ...start,
    coreMonsterHeaderRules: start.coreMonsterHeaderRules ?? all(),
    collectorPlacementRules: start.collectorPlacementRules ?? all(),
    fanaticRules: start.fanaticRules ?? all(),
    shufflingHorrorRules: start.shufflingHorrorRules ?? all(),
    darkestMidBossResolution: start.darkestMidBossResolution ?? all(),
    ancestorReplicationRules: start.ancestorReplicationRules ?? all(),
    ...(start.contentPacks?.includes("cove") && !start.deepHorrorsRules
      ? { deepHorrorsRules: all() }
      : {}),
  };
}

const scopes = {
  coreMonsterHeaderRules: "旧怪物属性口径的命令范围超出日志",
  collectorPlacementRules: "旧 Collect All 口径的命令范围超出日志",
  fanaticRules: "旧 Fanatic 口径的命令范围超出日志",
  shufflingHorrorRules: "旧 Shuffling Horror 口径的命令范围超出日志",
  darkestMidBossResolution: "旧最暗中途 Boss 结算的命令范围超出日志",
  ancestorReplicationRules: "旧 Ancestor 复制术命令范围超出日志",
  deepHorrorsRules: "旧 Deep Horrors 结算范围超出日志",
} as const;

const scopeKeys = Object.keys(scopes) as (keyof typeof scopes)[];
const counts = ["legacyCardReviewCommandCount", "legacyWealdTargetCommandCount"] as const;

function length(policy: QuestStart[keyof typeof scopes]) {
  return typeof policy === "object" ? policy.legacyCommandCount : 0;
}

/** 保存、读取、复用前缀都先检查原日志。旧 Cove 奇物计数只保留为历史元数据。 */
export function validateQuestHistory(start: QuestStart, count: number) {
  if ((start.legacyCardReviewCommandCount ?? 0) > count)
    throw new Error("旧卡牌口径的命令范围超出日志");
  if (
    start.legacyWealdTargetCommandCount !== undefined &&
    (!start.contentPacks?.includes("weald") || start.legacyWealdTargetCommandCount > count)
  )
    throw new Error("旧 Weald 目标数口径的命令范围与日志不一致");
  for (const key of scopeKeys) {
    if (length(start[key]) > count) throw new Error(scopes[key]);
  }
}

/** 恢复节点已从整局验证，只有副本内的旧行为范围可以截短。 */
export function recoveryStart(start: QuestStart, count: number): QuestStart {
  const prefix = { ...start };
  for (const key of counts) {
    if ((prefix[key] ?? 0) > count) prefix[key] = count;
  }
  for (const key of scopeKeys) {
    if (length(prefix[key]) > count) prefix[key] = { legacyCommandCount: count };
  }
  return prefix;
}

export function commandHistory(start: QuestStart, index: number): CommandHistory {
  return {
    cardReview: index < (start.legacyCardReviewCommandCount ?? 0),
    wealdTargets: index < (start.legacyWealdTargetCommandCount ?? 0),
    coreMonsterHeaders: index < length(start.coreMonsterHeaderRules),
    collectorPlacement: index < length(start.collectorPlacementRules),
    fanaticRules: index < length(start.fanaticRules),
    shufflingHorror: index < length(start.shufflingHorrorRules),
    darkestMidBossResolution: index < length(start.darkestMidBossResolution),
    ancestorReplication: index < length(start.ancestorReplicationRules),
  };
}
