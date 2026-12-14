# 归档脚本

这里保存**已执行完、不可重放**的一次性脚本，只作证据和追溯，不参与构建、lint、CI 或任何自动化流程。

- 不保证还能运行：相对路径、已删除的 handoff、已被后续批次覆盖的断言都可能失效。
- 不要为了“让归档脚本重新可跑”去改数据或当前脚本。
- 新的归档按 `archive/<YYYY-MM>/` 放置，文件名保留当时的日期后缀。
- 当前条目：
  - `2026-11/build-cove-print-icon-additions-2026-11-29*.mjs`：三批 Cove 图标追加，结果已并入旧追加表并收编至 `packages/data/dictionary/glyph-map.json`。
  - `2026-11/audit-hero-annotations.mjs`：Phase A0.5 英雄注解复核矩阵，输出已归档到 `docs/reviews/`。
  - `2026-12/audit-glyph-backlog-2026-12-13.mjs`：图标语义 v2 Stage 3 历史未审/冲突清零盘点脚本，结果已全部结案并写入 `packages/data/dictionary/glyph-map.json`。
