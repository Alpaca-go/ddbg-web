/**
 * Weald 任务卡的审阅出处（R 号）。
 *
 * 只供构建期登记，不进入核心任务对象；发布任务卡的 `verifiedRules` 仍按原值生成。
 * P2 会把这份映射归档到 `docs/reviews/`，并从 Weald 发布数据里移除。
 */
export const WEALD_QUEST_RULE_PROVENANCE: Readonly<Record<string, readonly string[]>> = {
  "quest:weald:p001": ["R-246", "R-240", "R-243", "R-038", "R-252"],
  "quest:weald:p002": ["R-244", "R-247", "R-240"],
  "quest:weald:p003": ["R-245", "R-240", "R-249"],
  "quest:weald:p004": ["R-241", "R-248", "R-249"],
  "quest:weald:p005": ["R-242", "R-249"],
  "quest:weald:p006": ["R-264", "R-265"],
  "quest:weald:p007": ["R-264"],
  "quest:weald:p008": ["R-264", "R-265"],
  "quest:weald:p009": ["R-264", "R-265"],
  "quest:weald:p010": ["R-264", "R-265"],
  "quest:weald:p011": ["R-264"],
  "quest:weald:p012": ["R-264", "R-265"],
  "quest:weald:p013": ["R-264", "R-265"],
  "quest:weald:p014": ["R-264", "R-265"],
  "quest:weald:p015": ["R-264"],
};
