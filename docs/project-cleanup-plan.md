# 交付前整洁化计划

2026-12-05 制定。目标不是“能跑”，而是交付时目录、文件名、模块边界和文档入口都经得起新维护者阅读。规则行为、卡牌数据和 `normalized/**` 输出不得改变。

## 验收标准

- 三个内容包（Core／Weald／Cove）的引擎、数据、测试骨架一致，`pnpm lint` 的结构检查通过。
- 引擎和数据文件名按“类型 + 角色”命名，不按开发批次、日期或动作描述命名。
- Web 的入口、共享展示层、战斗、正式桌面、沙盒各自边界清楚，根目录不再堆放组件。
- `tools/pipeline/scripts` 只留可运行入口；一次性脚本归档并在 README 标注不可重放。
- `docs/` 有索引，living 文档与历史记录分开；失效链接清零或明确标注历史。
- 无零引用死文件、无重复实现、无“同名不同义”模块。
- `typecheck`、`lint`、全量单元测试、生产构建通过；关键路径 Playwright 冒烟通过。

## 审计结论（2026-12-05）

| 区域     | 主要问题                                                                                                        | 处理批次     |
| -------- | --------------------------------------------------------------------------------------------------------------- | ------------ |
| 引擎三包 | 骨架已统一；Core 仍有动词式/场景式文件名，`heroes/` 前缀混用                                                    | B3           |
| 数据三包 | 骨架已统一；Core 房间/英雄按实体拆文件，Cove/Weald 用目录汇总；少量历史命名                                     | B4           |
| Web      | 根目录 13 个散落组件；`card-art` 混入战斗板件；`tabletop` 与 `dungeon-sandbox` 双向依赖；13 份卡图 URL 工具重复 | B1、B5       |
| tools    | 4 个带日期的一次性图标脚本、3 个 CE 导入脚本、6 个同模板 export 脚本；无 README                                 | B2           |
| docs     | 无总索引；`reviews/` 94 份、`phases/` 450 份、`handoffs/` 20 份历史记录未分层；7 处失效链接                     | B2、B6       |
| 根目录   | `.cache/` 3 GB 本地缓存已忽略；`test-results/` 已忽略；`assets/` 仅字体且被引用                                 | 无需入库改动 |

## 批次

### B0 标准（已完成）

- [扩展包结构标准](package-structure-standard.md)
- `check-package-structure.mjs` 接入 `pnpm lint`

### B1 Web 边界（已完成）

已完成：

- 8 个战斗专用组件移入 `apps/web/src/battle/`
- 3 个跨功能展示工具移入 `apps/web/src/shared/`
- `dungeon-stance-order.tsx` 移入 `dungeon-sandbox/expedition/`
- `battle-data-shared.ts` 从 `apps/web/` 根移入 `src/battle/`
- 4 个战斗板件移入 `card-art/battle/`
- `resolve-monster-skill-display.ts`、`quest-objective-line.ts` 移入 `shared/`
- 删除零引用 `resolve-monster-art.ts` 与 `tabletop/index.ts` 的死导出
- `ssr-test.ts`、`initial-threat-setup.ts` 移入 `e2e/helpers/`，53 个 spec 的引用已更新
- `quest-save-*` 归入 `dungeon-sandbox/save/`，同步 18 处 e2e 路径
- `card-face.tsx` 改为 `hero-skill-card-face.tsx`，组件改为 `HeroSkillCardFace`

### B2 tools 与 docs 入口（已完成）

已完成：

- 新增 `docs/README.md`、`tools/pipeline/README.md`
- 归档 3 个带日期的 Cove 图标脚本与 `audit-hero-annotations.mjs`
- 删除零引用且会截断数据的 `build-cove-print-icon-additions.mjs`
- 删除零引用 `tools/pipeline/src/`，同步清理 package exports 与 tsconfig
- `apps/web/docs/print-card-art-local.md` 移入 `docs/`，修正 `plan.md` 的规格书与卡图说明链接
- 修正 Cove 板块提案的 `letter-maps-v2` 与英雄审阅 xlsx 路径
- 新增 living 文档链接检查 `check-doc-links.mjs`，接入 `pnpm lint`
- ESLint 忽略 `tools/pipeline/archive/**`
- 3 个 `import-*-extract-from-ce.mjs` 移入 `scripts/import/`，补 README 并修正根路径
- `vite.save-profile.config.ts` 移入 `tools/pipeline/save-profile.config.ts`，改为无 `vite` 依赖的普通配置对象
- 同步更新 phase4／phase6／结构报告中的工具路径

### B3 引擎命名（已完成）

已完成：

- `deploy-heroes.ts` → `hero-deploy.ts`
- `deployed-boss-finish.ts` → `boss-finish.ts`
- `ensure-core-boss-scripts.ts` → `boss-scripts.ts`
- `combat-entry.ts` → `boss-combat-entry.ts`
- `pool-rebirth-flow.ts` → `battle-pool-of-rebirth-flow.ts`
- `abomination-skills.ts` → `hero-abomination-skills.ts`
- `skill-actor-health.ts` → `hero-skill-actor-health.ts`
- `skill-hero-health.ts` → `hero-skill-health.ts`
- `apply-active-boss-threat.ts` → `active-boss-threat.ts`
- `set-active-boss-threat.ts` → `active-boss-threat-command.ts`
- `establish-imminent-threat.ts` → `imminent-threat.ts`
- `default-boss-hooks.ts` → `boss-hooks.ts`
- `creeping-darkness-unholy-stress.ts` → `creeping-darkness.ts`
- `threat-is-real-no-l1-lair.ts` → `threat-is-real.ts`

保留：`face-the-threat-*` 保留模式名，避免把“迫近威胁”这一战役模式缩写成语义更弱的 `embark-*`。

### B4 数据命名（评估完成，不迁移）

- Core 的房间与英雄数据按实体拆模块（`ancestor-room.ts` + `ancestor-room.build.ts`），Cove/Weald 用 `room.ts` + `room-effect-catalog.ts` 汇总。这是内容成熟度与表达方式差异，不是目录错误。
- 迁移到统一目录会改动构建器输出和 `normalized` 生成路径，风险高于收益；[扩展包结构标准](package-structure-standard.md) 已把这类差异列为允许项。
- 只做低风险整理：包根已清空、schema／build 成对命名已核对；后续新增数据按现行规范走。

### B5 去重（已完成）

- 14 份 `PRINT_CARD_ART_PUBLIC_PREFIX` / `cachedPrintXUrl` 收敛到 `card-art/print-art-url.ts`，各 `cachedPrintXUrl` 保留为薄包装
- `scouting-panel` 与 `formal-tabletop-scouting-panel` 的重复补给行收敛到 `expedition/provision-tally.ts`
- `resolve-monster-art`、`tabletop/index` 死导出清理

### B6 历史文档分层（评估完成，保留目录）

- `phases/`、`reviews/`、`handoffs/` 已按记录类型分层；再按月下移会牵动 368 条内部相对链接和 31 处代码引用，收益低于风险，**不搬迁**。
- 删除 5 个零引用 Office 二进制（`*review-2026-11-09.docx`）；保留被引用的 `hero-skill-review-2026-11-08.xlsx`。
- 活跃测试已切断对 `docs/handoffs/` 的直接读取；`handoffs/*.json` 仅保留作历史交接与归档脚本参照，living 文档链接由 `check-doc-links.mjs` 持续校验。

### B7 最终验证（已完成）

- `pnpm typecheck`：通过
- `pnpm lint`：通过（ESLint、Prettier、结构检查、living 文档链接、图标索引）
- `pnpm test --maxWorkers=2`：**695 文件、5,608 项通过、1 项跳过**
- `pnpm build`：通过
- e2e：`core/smoke`、`core/formal-battle`、`weald/hag-i` 通过；`hag-i` 的原“七位 Boss”断言已按当前地点 Boss 池文案更新
- `git status` 确认 `normalized/` 零 diff

## 约束

- 只做移动、改名、删除死代码和文档整理；不改规则、数值、卡牌 ID、schema 字符串。
- 每次移动后先 `typecheck`，再跑受影响测试；涉及字符串路径（Vite、Playwright、工具脚本）时额外跑对应检查。
- 一次性脚本不直接删除证据：优先移入 `tools/pipeline/archive/<YYYY-MM>/`，确认无引用且会破坏数据时才删除。
- 不为了目录对称创建空壳模块或空目录。
