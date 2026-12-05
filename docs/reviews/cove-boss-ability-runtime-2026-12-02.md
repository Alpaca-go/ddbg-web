# Cove 三 Boss 能力卡运行时收口（2026-12-02）

## 范围与基线

- 分支：`cursor/cove-boss-ability-runtime-54a7`
- 基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`
- 权威：印刷包 Boss Abilities p004–p018；DDBG·规则书 2026-12-01 审阅（未改 `docs/rulings.md`）

## 已接线（印刷审阅 + Kyries 拍板）

| Boss           | 能力                | 运行时要点                                                                                                |
| -------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| Shambler I–III | Thick Darkness      | 进探索 Torch：I −1、II −2、III −3（数据 + `dungeonTorchDropOnDungeonEntry`）                              |
| Shambler       | 战斗/村庄           | 开战火把 0、触手上限 2、Unfortunate/Dreamlight/Dark Sun（既有）；祭坛 **hold**                            |
| Siren I–III    | Song of Desire      | 每轮 Siren **首次行动前**，英雄按姿态序向红星 **H** 移 1；**无 charm**；事件保留在 `prepareMonsterAction` |
| Siren          | 召唤                | Devour / Pressure Crash：**规则书 p.31** 首空 Stance Slot + `monsterStanceAreas` 落点                     |
| Siren          | Songs in the Dark   | I scout −1；**II 空白面可选重掷 1 次**（玩家选择，非自动）；III scout −2                                  |
| Siren          | Luring Tunes        | I 首日随机 1 英雄；II 首日全体；III 前两日全体；封锁建筑不访问                                            |
| Drowned Crew   | All Hands On Deck   | 无 Anchorman 时按 **p.31** 召唤同级 Anchorman，代替本回合技能                                             |
| Drowned Crew   | Mutiny              | 目标最远、距离 2；对目标 **debuff 4t**（数据已录入，Kyries 拍板）                                         |
| Drowned Crew   | Anchorman Heave To! | 目标最远、距离 3；stun/debuff/Pull 如上；**自疗 I/II/III = 9/14/19**（Kyries 已拍板，数据）               |
| Drowned Crew   | Merry Shanties      | 开战 Unholy/Eldritch 怪物 Buff 2t                                                                         |
| Drowned Crew   | Haunted Shanties    | 生成后 Unholy/Eldritch 中 Life 最高者 **guard 3t**（Kyries 拍板）                                         |
| Drowned Crew   | Eldritch Shanties   | 生成 Unholy/Eldritch **protection 2t**（**仅** `playMonsterSkill` 路径叠一次，不重复）                    |
| Drowned Crew   | Repay 系列          | 建筑服务费 +1/+2/+3 金                                                                                    |

## 保持 hold（未自行闭合）

- **板块几何**：`monsterStanceAreas` / 房间落点像素未核实（#845），不接未签名几何
- Shambler 祭坛：几何 / 花费 1 探索行动（#845 `geometryVerified`）
- Mutiny / Heave To! **图标**与卡面像素对齐：待印复核（数值已拍板，不写未核实几何）
- Siren 完整 AI、非 Devour·Pressure 召唤：**未改**
- 英雄 II/III 战斗技能、正式村庄入口、#874 威胁池：**未改**
- `geometryVerified` / `usable` / `runtimeReady`：**未翻**

## 验证

```bash
pnpm typecheck
pnpm --filter @ddbg/engine exec vitest run packages/engine/tests/cove/bosses
```

（本 PR 草稿：**先不合入** `cove`。）
