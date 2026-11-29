# Cove 任务卡图标第二批落地（Kyries t59u）

- 父 PR：**#846**（分支 `cursor/cove-quest-icon-rulings-2026-11-29-d48a`）
- 本批词典 PR：叠在 #846 之上，不改 #846 已有 rank 1082–1097 共 16 行
- 机器可读清单：`cove-icon-decisions-confirmed-2026-11-29-t59u.json`（`land` 114 条）

## 裁定原文

「反正我的意思就是hash可以有很多个，但是同类icon应该并入同一语义下」

实现：`copy_existing_key` — 保留新指纹，拷贝已有语义 key；禁止 `merged_into` 式指纹合并。

## 验收要点

1. additions rank 1098–1211 共 114 条，均无 `merged_into=`
2. B1 `67dc216fc3` 以 `room_type` + 模板 `e6bfc7f0e2` 入库；不反转 `7608a63135` remap
3. `skip_summary` 中 300 项均未写入
4. 禁用模板 `5281dfacce`、`1154a8a4d4` 未作 primary_template
5. 执行层（`printIcon` / 归一化 / 引擎）未改
