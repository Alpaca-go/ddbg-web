# 文档索引

本目录分三层：**运行规范／开发入口**（living）、**规格与计划**、**历史归档与审阅证据**。新增文档先确认属于哪一层，不要往根目录堆一次性记录。

## 运行规范与开发入口

| 文档                                                           | 用途                                  |
| -------------------------------------------------------------- | ------------------------------------- |
| [plan.md](plan.md)                                             | 开发大纲与阶段目标                    |
| [rulings.md](rulings.md)                                       | 项目裁定（R-xxx / Q-xx）              |
| [rulings-notes.md](rulings-notes.md)                           | 裁定背景与讨论记录                    |
| [id-naming-rules.md](id-naming-rules.md)                       | 实体 ID 命名规范（必读）              |
| [repo-layout.md](repo-layout.md)                               | 仓库分层、测试与部署边界              |
| [content-data-conventions.md](content-data-conventions.md)     | 数据文件命名与结构规范                |
| [package-structure-standard.md](package-structure-standard.md) | Core／Weald／Cove／Warrens 包骨架标准 |
| [data-legend.md](data-legend.md)                               | 卡面图标图例                          |
| [icon-semantic-dictionary.md](icon-semantic-dictionary.md)     | 图标语义词典                          |
| [print-card-art-local.md](print-card-art-local.md)             | 本地印刷卡图导出与缓存说明            |
| [project-cleanup-plan.md](project-cleanup-plan.md)             | 交付前整洁化批次与验收记录            |

## 规格与计划

- [spec/](spec/)：核心盒与 Weald 规则规格书；`core-rules-spec-v0.3.md` 为现行稿。
- [plans/weald-development-plan.md](plans/weald-development-plan.md)、[plans/cove-development-plan.md](plans/cove-development-plan.md)、[plans/warrens-development-plan.md](plans/warrens-development-plan.md)：扩展包进度与下一步。
- [plans/content-icon-semantic-workflow.md](plans/content-icon-semantic-workflow.md)：新增／修改内容图标时必读。
- [plans/hero-skill-effect-migration.md](plans/hero-skill-effect-migration.md)：英雄技能效果迁移清单。
- [plans/PLAN-2026-12-02-icon-semantic-v2.md](plans/PLAN-2026-12-02-icon-semantic-v2.md)：图标语义 v2 设计稿（待确认）。

## 历史归档与审阅证据

以下目录为只读历史记录与审阅依据（无引用的早期流水、交接稿与过期快照已于 2026-12-06 清理，仍可在 Git 历史中查阅）：

- `archive/`：被现行文档引用的历史专题与已完成迁移计划（含 `archive/plans/`）。
- `reviews/`：逐卡、逐房间、逐图标审阅记录；`letter-maps/` 是配套图。
- `phases/`：仅保留被现行裁定、大纲或卡图流水线 README 引用的阶段说明。
- `handoffs/`：仅保留被大纲引用的桌面 UI 交接稿，以及被 `tools/pipeline/archive/2026-11/` 归档脚本与代码注释引用的 Cove 图标确认 JSON。

## 命名约定

- living 文档：`<topic>.md`，不带日期，放根目录或 `spec/`、`plans/`。
- 历史记录：`<slug>-YYYY-MM-DD.md`，日期放末尾，归入 `archive/` 或 `reviews/`。
- 不使用中文文件名；文件名用 kebab-case。
- 文档内引用优先相对链接；迁移或清理前先跑 `node tools/pipeline/scripts/check-doc-links.mjs`。
