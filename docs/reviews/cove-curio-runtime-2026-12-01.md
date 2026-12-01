# Cove 奇物运行时（已核准效果接线）

日期：2026-12-01  
分支：`cursor/cove-curio-runtime-6793`（基线 `origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`）

## 范围

- `buildCurioResolutionSteps`：Cove 卡按印刷行序结算；`stress` / `rollProvision` 可执行；遇 `effect: null`（Q-186）停点，不跳过未知行。
- `dungeonCurioCatalogValid`：Cove 出征须勾选 `cove` 包且牌堆为 8 通用 + 16 当地。
- `resolveCurioRows`：统一走行序步骤；Q-186 停点文案含 `Q-186`，不弃牌。

未改：`curio.json` 数据、牌堆构建、Boss/PvP/英雄、hash 落盘。

## 16 张逐卡行状态（64 行）

| 卡 ID | 行 1 | 行 2 | 行 3 | 行 4 |
| --- | --- | --- | --- | --- |
| `curio:cove:p001` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p002` | Q-186 | Q-186 | Q-186 | rollProvision ✓* |
| `curio:cove:p003` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p004` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p005` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p006` | Q-186 | Q-186 | Q-186 | Q-186 |
| `curio:cove:p007` | Q-186 | Q-186 | Q-186 | Q-186 |
| `curio:cove:p008` | Q-186 | Q-186 | Q-186 | Q-186 |
| `curio:cove:p009` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p010` | stress +1 ✓ | Q-186 | Q-186 | Q-186 |
| `curio:cove:p011` | stress +1 ✓ | Q-186 | Q-186 | rollProvision ✓* |
| `curio:cove:p012` | Q-186 | Q-186 | Q-186 | rollProvision ✓* |
| `curio:cove:p013` | Q-186 | Q-186 | Q-186 | Q-186 |
| `curio:cove:p014` | Q-186 | Q-186 | Q-186 | Q-186 |
| `curio:cove:p015` | stress +1 ✓ | Q-186 | Q-186 | rollProvision ✓* |
| `curio:cove:p016` | Q-186 | Q-186 | Q-186 | Q-186 |

✓ = 目录已核准、运行时可结算。  
\* = 行前仍有 Q-186 行时，按印刷顺序先在早行停点，不能跳到行末补给骰。

**合计**：12 行可结算（9× `stress`，3× 行内 `rollProvision` 在无前置停点时；另 4 张卡行末 `rollProvision` 因前置 Q-186 当前不可达）；52 行 Q-186。

## 验证

| 命令 | 退出码 |
| --- | --- |
| `pnpm exec vitest run packages/engine/tests/cove/cove-curio-runtime.test.ts packages/engine/tests/shared/dungeon/dungeon-curio-catalog.test.ts packages/data/tests/cove/curios/curio.build.test.ts` | 0 |
| `pnpm exec tsc -p packages/data --noEmit` | 0 |
| `pnpm exec tsc -p packages/engine --noEmit` | 2（基线既有：`packages/engine/tests/cove/mechanics.test.ts` 中 `coveMechanics: undefined` 类型错误，与本刀无关） |