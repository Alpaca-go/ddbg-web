# Cove 奇物运行时（已核准效果接线）

日期：2026-12-01  
分支：`cursor/cove-curio-runtime-6793`（基线 `origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`）

## 范围

- **运行时（R-069、R-220、Q-60）**：Cove 卡只要仍有 `effect: null` 行，**整卡不结算**（含停点前的 `stress +1` 与行末 `rollProvision`）；不弃牌，保留抽前 Torch 决定；未知行不当空白或装饰。
- **数据目录**：`curio.json` 中 12 行已写入词典确认效果、52 行 `effect: null`；行上 `reason` 里的「Q-186」仅为**数据停点标签**，不是 `docs/rulings.md` 裁定编号。
- **`dungeonCurioCatalogValid`**：Cove 出征须勾选 `cove` 包且牌堆为 8 通用 + 16 当地。

未改：`curio.json` 数据、牌堆构建、Boss/PvP/英雄、hash 落盘。

## 16 张逐卡（目录 vs 运行时）

| 卡 ID             | 目录已核准行（数据）            | 当前运行时     |
| ----------------- | ------------------------------- | -------------- |
| `curio:cove:p001` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p002` | 行 4 rollProvision              | 整卡 Q-60 停点 |
| `curio:cove:p003` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p004` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p005` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p006` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p007` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p008` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p009` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p010` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p011` | 行 1 stress、行 4 rollProvision | 整卡 Q-60 停点 |
| `curio:cove:p012` | 行 4 rollProvision              | 整卡 Q-60 停点 |
| `curio:cove:p013` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p014` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p015` | 行 1 stress、行 4 rollProvision | 整卡 Q-60 停点 |
| `curio:cove:p016` | （无）                          | 整卡 Q-60 停点 |

**目录**：12 行非空效果（`12438e9a49` / `ae45f5bcb3`），52 行 `effect: null`。  
**运行时**：16 张均因存在未核准行而整卡停点；Kyries 逐卡核准**全部四行**后方可按行序整卡结算。

## 验证

| 命令                                                                                                                                                                                                | 退出码                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run packages/engine/tests/cove/cove-curio-runtime.test.ts packages/engine/tests/shared/dungeon/dungeon-curio-catalog.test.ts packages/data/tests/cove/curios/curio.build.test.ts` | 0                                                                                                                |
| `pnpm exec tsc -p packages/data --noEmit`                                                                                                                                                           | 0                                                                                                                |
| `pnpm exec tsc -p packages/engine --noEmit`                                                                                                                                                         | 2（基线既有：`packages/engine/tests/cove/mechanics.test.ts` 中 `coveMechanics: undefined` 类型错误，与本刀无关） |
