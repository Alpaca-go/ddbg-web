# Cove SPECIAL / setAside 运行时接线审阅（2026-12-01）

基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。草稿 **PR #872**（`cursor/cove-special-setaside-runtime-918e`），**先不合入**。

## 本轮收口（consume + blight brief）

| 项                   | 裁定 / 行为                                                                                                                                                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **p009 / p013 旁置** | Kyries + DDBG·开发代批（核心 R25）：房间 2/5/6/8 旁置；遭遇结束（胜利、第四轮撤退、按逃跑处理的全灭）即 `coveConsumeSetAsideAfterEncounter` 离开抽取池；**不**因逃跑肃清房间或动代币；再进未清理格从剩余池抽；回村四张放回并清空 secured |
| **p001/p005/p014**   | 不进 `coveSecuredRoomCardIds`（无 `coveConsumeSetAsideAfterObjective`）；同张可再抽；未另开回池状态机                                                                                                                                    |
| **Unclean Waters**   | 印刷：按**击杀次数**；一技双杀各算一次，堆叠不合并；仅击杀者；hash 分键；同一 casualty 实体 id 重复列入 casualty 列表不按二次击杀计                                                                                                      |
| 数据                 | `coveConsumeSetAsideAfterObjective` on p009/p013；`COVE_CONSUME_SET_ASIDE_ON_CLEAR_IDS`                                                                                                                                                  |

## 上一轮收口（runtime brief 四项）

| 项               | 行为                                               |
| ---------------- | -------------------------------------------------- |
| p015 回村        | 污染饰品结束后 `convertResolve`                    |
| p009 / p013 抽怪 | 仅 Cove 牌堆 + p013 Squiffy                        |
| p003 / p008 容量 | 四格容量补满；p008 再抽 1                          |
| Unclean          | `recordEncounterSkill` 接线（击杀者、分键 blight） |

## 印刷收口（同 PR）

p005 净化不花行动；p015 暂不处理；p014 可重复搜寻 + R-047 金币。

## 行动结算（p001 / p005 / p014 / p015）

`cove-quest-area-markers.ts` + 引擎 `read*Action` / 命令（web UI 仍 hold）。

## 仍 hold

- p010/p011 负面奇物整卡结算（Q-60）
- **p001/p005 `coveReturnSetAsideAfterObjective` 遭遇后回池**：元数据已有，引擎专用路径未另开（现行为：未消耗 secured，同张可再抽；与 p009 区分靠 `coveConsumeSetAsideAfterObjective`）
- 未签字 hash；`geometryVerified`；Boss/Stygian；web `read*Action`
- `packages/engine/tests/cove/mechanics.test.ts` 基线类型；全仓 Prettier 片状失败

## 测试

```bash
pnpm exec vitest run packages/engine/tests/cove/quests/
```

（27 例，含 `cove-deep-ones-set-aside`、`cove-unclean-waters` 双杀腐蚀）

## 规则依据

The Deep Ones 印刷 Objective Rooms 2/5/6/8；Unclean Waters「When a Hero kills a Cove Monster」；Kyries / 规则书 2026-12-01。
