# 文档索引

本目录分三层：**运行规范／开发入口**（living）、**规格与计划**、**历史归档与审阅证据**。新增文档先确认属于哪一层，不要往根目录堆一次性记录。

## 运行规范与开发入口

| 文档                                                       | 用途                                           |
| ---------------------------------------------------------- | ---------------------------------------------- |
| [plan.md](plan.md)                                         | 开发大纲与阶段目标                             |
| [rulings.md](rulings.md)                                   | 项目裁定（R-xxx / Q-xx）                       |
| [rulings-notes.md](rulings-notes.md)                       | 裁定背景与讨论记录                             |
| [id-naming-rules.md](id-naming-rules.md)                   | 实体 ID 命名规范（必读）                       |
| [repo-layout.md](repo-layout.md)                           | 仓库分层、扩展包结构标准、测试与部署边界       |
| [content-data-conventions.md](content-data-conventions.md) | 数据文件命名与结构规范                         |
| [data-legend.md](data-legend.md)                           | 卡面图标图例与全局图标语义目录 v1              |
| [print-card-art-local.md](print-card-art-local.md)         | 本地印刷卡图导出流水线、各类卡图映射与缓存说明 |

## 规格与计划

- [spec/](spec/)：核心盒与 Weald 规则规格书；`core-rules-spec-v0.3.md` 为现行稿。
- [plans/weald-development-plan.md](plans/weald-development-plan.md)、[plans/cove-development-plan.md](plans/cove-development-plan.md)、[plans/warrens-development-plan.md](plans/warrens-development-plan.md)：扩展包进度与下一步。
- [plans/content-icon-semantic-workflow.md](plans/content-icon-semantic-workflow.md)：新增／修改内容图标时必读。
- [plans/hero-skill-effect-migration.md](plans/hero-skill-effect-migration.md)：英雄技能效果迁移清单。
- [plans/PLAN-2026-12-02-icon-semantic-v2.md](plans/PLAN-2026-12-02-icon-semantic-v2.md)：图标语义效果解释表与全仓收敛正式实施计划（已确认方向）。

## 历史归档与审阅证据

以下目录为只读历史记录与审阅依据（无引用的早期流水、交接稿与过期快照已清理，仍可在 Git 历史中查阅）：

- `archive/`：被现行文档引用的历史专题、整洁化结案记录、桌面 UI 交接与 UX 历史、`archive/plans/` 已完成迁移计划，以及 `archive/cove-icon-decisions/` 图标确认 JSON。
- `reviews/`：逐卡、逐房间、逐图标审阅汇总与证据（核心房间几何、核心 Boss 入口、英雄注解、溯源核对、Cove 词典/内容/运行时汇总、Weald 审阅及 `letter-maps/` 配套图）。
- `phases/`：仅保留被现行裁定或大纲直接引用的阶段说明。

## 命名约定

- living 文档：`<topic>.md`，不带日期，放根目录或 `spec/`、`plans/`。
- 历史记录：`<slug>-YYYY-MM-DD.md`，日期放末尾，归入 `archive/` 或 `reviews/`。
- 不使用中文文件名；文件名用 kebab-case。
- 文档内引用优先相对链接；迁移或清理前先跑 `node tools/pipeline/scripts/check-doc-links.mjs`。
