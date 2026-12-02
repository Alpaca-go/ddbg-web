# 方案：R/Q 引用解耦（2026-12-02）

> 状态：执行中。目标是把 `R-xxx` / `Q-xxx`（含 `R20` 这类简写）从**发布数据、构建守卫和玩家可见消息**里移出，
> 让代码与数据只表达语义；裁定与审阅历史继续留在 `docs/`。不移动规则数值，不新增裁定。

## 1. 现状

| 区域                       | `R-xx` | `Rxx` | 性质                                                                      |
| -------------------------- | ------ | ----- | ------------------------------------------------------------------------- |
| `docs/`                    | 9343   | 3105  | 裁定/规格/审阅，保留                                                      |
| `packages/engine/src`      | 1603   | 766   | 主要是错误/事件消息，少量注释                                             |
| `packages/data/src`        | 612    | 41    | 字段定义、构建守卫、消息                                                  |
| `packages/data/normalized` | 210    | 2     | 扩展包的 `ruling` / `verifiedRules` / `pendingReview`，核心少量图样元数据 |
| `packages/engine/tests`    | 693    | 178   | 注释、标题、消息断言                                                      |
| `apps/web`                 | 103    | 38    | 界面文案、注释                                                            |

没有发现按 R/Q 编号分支的运行时代码（无 `if (id === "R-..."`）。真正的耦合集中在：

- 扩展包数据字段：`ruling` / `rulings` / `verifiedRules` / `verifiedRuleRulings` / `pendingReview`。
- 构建守卫：`higher-quests` 要求 `verifiedRules` 含 R-264/265/266；`crone` 要求含 R-253；
  `quest-cards.build` 要求非空；`room-tile` 用 `pendingReview.length` 判完成。
- 运行时消息：`rejectBattleCommand`、事件 `message`、web 文案里的 `（R-048）`、`R31`。
- 旧档/图样元数据：`hero_skill` 的 `"Debuff (R-089 card-specific)"`、`virtue_affliction` 的
  `icon.approval: "R-056"`、英雄属性 `approval: "kyries_review_..."`。

## 2. 原则

1. **文档保留**：`docs/rulings.md`、规格书、审阅记录不移除 R/Q。
2. **语义优先**：数据/代码用显式状态或语义字段；R 号只在文档与测试标题里做追溯。
3. **旧档优先**：进入存档快照的字段（图样含义、`approval`、Weald `ruling`）不能直接删；
   先提供精确旧形状转换，再改发布数据。
4. **小步绿线**：每批独立 PR，批次结束跑定向测试；全量只在批次边界跑。
5. **不批量删注释**：注释是审计线索；只在改对应代码时顺手收敛，不单独开“删注释”批。

## 3. 分阶段

| 阶段 | 范围              | 说明                                                                                                                            |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| P1.1 | 核心任务审阅字段  | **完成（2026-12-02）**：15 条 `verifiedRuleRulings` 从 `basic-quests` 移到 Weald 审阅映射；发布数据零差异                       |
| P1.2 | 核心图样元数据    | **完成（2026-12-02）**：`R-089` 含义语义化、`R-056` approval 移除；旧档精确转换 + 单元测试；核心盒发布数据已无 R/Q              |
| P1.3 | 核心构建错误      | **完成（2026-12-02）**：43 个 core 数据文件、139 条构建期错误去掉 R 号；相关测试改语义断言；存档不受影响                        |
| P2   | Weald provenance  | 清 `ruling` / `rulings` / `verifiedRules` / `verifiedRuleRulings` / `pendingReview`；构建守卫改语义状态；旧档转换；归档审阅文档 |
| P3   | Cove provenance   | 在 `origin/cove` 分支做；保留 `Q-186` 到内容核准时一起清                                                                        |
| P4   | 跨包运行时消息/UI | 核心 + Weald + web 一次清理；按 bosses → hamlet → dungeon → web 分小批；测试改语义断言                                          |
| P5   | 注释/标题（可选） | 随所属批次顺手处理，不单独立项                                                                                                  |

## 4. P1.1 明细

- 把 `basic-quests.ts` 每个任务的 `verifiedRuleRulings` 列表移入
  `packages/data/src/weald/quests/quest-rule-provenance.ts`（Weald 审阅映射，P2 再归档）。
- `quest-cards.build.ts` 改为按任务 ID 取该映射；发布 `quest_cards.json` 的 `verifiedRules` 值保持不变。
- 更新 `packages/engine/tests/weald/basic-quests.test.ts`：不再断言核心任务的审阅字段，
  改为断言发布任务卡仍带对应审阅值（或指向映射）。
- 验收：核心 `packages/data/src/core` 不再出现 `verifiedRuleRulings`；重建 20 份核心盒文件零差异；
  Weald `quest_cards.json` 零差异；定向测试通过。

## 5. 执行记录（2026-12-02）

- P1.1：新增 `packages/data/src/weald/quests/quest-rule-provenance.ts`，承接 15 条任务审阅 R 号；
  `basic-quests.ts` 不再带 `verifiedRuleRulings`；`quest-cards.build.ts` 改读映射，发布 Weald
  `quest_cards.json` 逐字节不变。
- P1.2：`bounty-statuses.ts` 的 `R-089` 图样含义改为 `Debuff` / `减益`；
  `approved-resolve-icons.build.ts` 不再写 `approval: "R-056"`。新增
  `upgradeLegacyIconMetadata`，只按精确旧值升级旧档，并加单元测试。
  重新生成后核心盒 `hero_skill.json`、`virtue_affliction.json` 只剩预期差异；
  `packages/data/normalized/corebox` 已无 R/Q 引用。
- P1.3：`packages/data/src/core` 的 139 条构建期 `throw` 消息去掉 R 号；对应
  compiled-support / bounty / higher-defence / stygian-rooms 测试改为语义断言。
  核心数据构建错误已无 R/Q 引用。
- 验证：data typecheck、normalize 15 项、quest-cards / basic-quests / 旧档 quest-save /
  bounty / resolve-trigger / legacy 图标测试通过。
- 全量复跑：**642 文件（641 通过、1 跳过）／5397 项（5386 通过、11 跳过，2384 秒）**，退出码 0。
- 下一步：P2 Weald provenance（字段、构建守卫、旧档转换、审阅归档）。

## 6. 验收与风险

- 每批：`typecheck`、`lint`、定向测试；P2/P4 结束复跑全量绿线（允许已注明的种子跳过）。
- 风险：旧档快照包含图样含义/approval/Weald ruling；必须先加精确转换，否则旧档严格回放失败。
- 风险：消息被测试逐字匹配；P4 要同步测试，事件消息也可能进入回放比较。
- 风险：`pendingReview` 可能被 UI 展示；P2 先确认消费方，再替换为语义状态。
