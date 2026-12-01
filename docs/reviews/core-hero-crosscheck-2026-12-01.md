# 核心英雄目录交叉检查（2026-12-01）

范围：18 名英雄、378 招、54 张属性卡（核心盒发布目录）。按既有 `hNN` 注解分组抽查残留准入、
重复参数与旧档来源字段。本批只修复一处实际运行时耦合，发布目录零差异。

## 检查结果

- **发布目录。** `hero_skill.json` 与 `hero_stat.json` 中没有 `annotation_*`、`verified_*`、
  `ruling` 或 R/Q 编号；技能效果参数由各 `hNN` 的 `entries` 登记一次，引擎读 `rules`，
  未发现第二份数值登记。引擎源码不再读取 `annotation_*`，也没有 `switch (card.id)` 式分支。
- **注解层。** `annotations/` 的 R/Q 注释按 [注解 README](../../packages/data/src/core/heroes/annotations/README.md)
  随对应行保留，属行级审阅记录，不进入发布目录。`bounty-statuses.ts` 仍有一处逐卡布局修正
  （Mark for Death I 的区间射程 `0-2`），代码先核对印刷数字再写入 `annotation_range`；
  数值只用于该卡，未发现重复登记。后续可并入 `fixes`，本批不改行为。
- **属性卡来源字段。** 发布目录仍有 108 个 `approval` 审阅日期（54 张卡各一个顶层值、
  12 个 `conditionDefence`、42 个 `higherConditionDefence`）。这些是审核出处，不含 R/Q；
  因属性卡随 `battleCatalog.heroStats` 写入旧档，移除需要存档格式批次与嵌套旧档转换，
  本批保留并记录在待办。R 编号与审阅叙述已在 `docs/rulings.md`（R-081／R-088／R-094／R-095／R-215 等）。
- **高等级防御版本判定。** `readHigherHeroDefence` 仍以 `approval` 值区分「2026-11-10 复核版」
  与「复核前版本」。这是旧档回放的承重点：网页的 `preHeroStatReviewTaskSources` 会为两张
  Warrens 卡重建复核前的旧值（旧 `approval`），若改为只按卡身份判定，旧日志会读到复核版并
  拒绝该卡。保留该判定，记录为后续格式批次的迁移项（可用显式 revision 枚举＋旧档映射替代）。

## 本批修复

`apps/web/src/dungeon-sandbox/task-sources.ts` 的旧属性目录曾直接比较
`higherConditionDefence.approval === "kyries_review_2026-11-10"` 来决定哪些卡回退到复核前版本。
现改为数据层导出的 `isRevisedHigherDefence(<rawId>:<face>)`，按已核准卡身份识别同一批复核卡；
审阅日期只作为数据里的审核出处，不再参与分支。复核集合本身不变（22 张），旧档行为不变。
对应数据测试改用同一谓词，不再以审阅日期字符串筛选。

## 待验收

- 旧档严格回放：复核前旧属性目录、两张 Warrens 卡重建旧值、其余属性卡保持当前版本。
- 18 名英雄技能目录与注解层零差异（重建后 `hero_skill.json` 不变）。
- 若后续移除属性卡 `approval`，需同批提供嵌套旧档转换并重跑回放。
