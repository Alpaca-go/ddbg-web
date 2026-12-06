# 文档索引

本目录分三层：**运行规范／开发入口**（living）、**规格与计划**、**历史记录**。新增文档先确认属于哪一层，不要继续往根目录堆一次性记录。

## 运行规范与开发入口

| 文档                                                           | 用途                         |
| -------------------------------------------------------------- | ---------------------------- |
| [plan.md](plan.md)                                             | 开发大纲与阶段目标           |
| [rulings.md](rulings.md)                                       | 项目裁定（R-xxx / Q-xx）     |
| [rulings-notes.md](rulings-notes.md)                           | 裁定背景与讨论记录           |
| [id-naming-rules.md](id-naming-rules.md)                       | 实体 ID 命名规范（必读）     |
| [repo-layout.md](repo-layout.md)                               | 仓库分层、测试与部署边界     |
| [content-data-conventions.md](content-data-conventions.md)     | 数据文件命名与结构规范       |
| [package-structure-standard.md](package-structure-standard.md) | Core／Weald／Cove 包骨架标准 |
| [data-legend.md](data-legend.md)                               | 卡面图标图例                 |
| [icon-semantic-dictionary.md](icon-semantic-dictionary.md)     | 图标语义词典                 |
| [project-cleanup-plan.md](project-cleanup-plan.md)             | 交付前整洁化批次与验收       |

## 规格与计划

- [spec/](spec/)：核心盒与 Weald 规则规格书；`core-rules-spec-v0.3.md` 为现行稿。
- [plans/weald-development-plan.md](plans/weald-development-plan.md)、[plans/cove-development-plan.md](plans/cove-development-plan.md)：两套扩展的进度与下一步。
- [plans/content-icon-semantic-workflow.md](plans/content-icon-semantic-workflow.md)：新增／修改内容图标时必读。
- [plans/hero-skill-effect-migration.md](plans/hero-skill-effect-migration.md)：英雄技能效果迁移清单。
- `plans/PLAN-2026-11-*.md` 是带日期的一次性迁移计划，完成后作为历史保留。

## 历史记录

以下目录是**带日期的批次记录**，默认只读，不作为当前规则依据：

- `phases/`：开发阶段流水（2026-10 至 2026-11）。
- `reviews/`：逐卡、逐房间、逐图标审阅记录；`letter-maps/` 是配套图。
- `handoffs/`：历史交接记录。现行代码与活跃测试已不再读取 `handoffs/`；仅 `tools/pipeline/archive/2026-11/` 内的历史归档脚本仍引用其中 3 份 JSON，按只读历史保留。

根目录中带日期的 `*-YYYY-MM-DD.md`、`HANDOFF-*`、一次性调研记录属于历史，后续按 [project-cleanup-plan.md](project-cleanup-plan.md) 的 B6 批次统一归档。

## 命名约定

- living 文档：`<topic>.md`，不带日期。
- 历史记录：`<slug>-YYYY-MM-DD.md`，日期放末尾。
- 不使用中文文件名；文件名用 kebab-case。
- 文档内引用优先相对链接；迁移历史目录前先跑链接检查。
