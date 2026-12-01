# Cove 三 Boss 能力卡运行时收口（2026-12-02）

## 范围与基线

- 分支：`cursor/cove-boss-ability-runtime-54a7`
- 基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`
- 权威：印刷包 Boss Abilities p004–p018；DDBG·规则书 2026-12-01 审阅（未改 `docs/rulings.md`）

## 已接线（印刷审阅 + 本次拍板）

| Boss | 能力 | 运行时要点 |
| ---- | ---- | ---------- |
| Shambler I–III | Thick Darkness | 进探索 Torch：I −1、II −2、III −3（数据 + `dungeonTorchDropOnDungeonEntry`） |
| Shambler | 战斗/村庄 | 开战火把 0、触手上限 2、Unfortunate/Dreamlight/Dark Sun（既有）；祭坛 **hold** |
| Siren I–III | Song of Desire | 每轮 Siren **首次行动前**，英雄按姿态序向红星 **H** 移 1；**无 charm** |
| Siren | 召唤 | I Pressure/Devour；II/III 印刷表（既有 targetArea 链） |
| Siren | Songs in the Dark | I scout −1；II 探索空白重掷 1 次；III scout −2 |
| Siren | Luring Tunes | I 首日随机 1 英雄；II 首日全体；III 前两日全体；封锁建筑不访问 |
| Drowned Crew | All Hands On Deck | 既有（无 Anchorman 召唤代替技能） |
| Drowned Crew | Merry Shanties | 开战 Unholy/Eldritch 怪物 Buff 2t |
| Drowned Crew | Haunted Shanties | 生成后 Unholy/Eldritch 中 Life 最高者 **guard 3t**（Kyries 拍板） |
| Drowned Crew | Eldritch Shanties | 生成 Unholy/Eldritch **protection 2t** |
| Drowned Crew | Repay 系列 | 建筑服务费 +1/+2/+3 金 |

## 保持 hold（未自行闭合）

- Shambler 祭坛：几何 / 花费 1 探索行动（#845 `geometryVerified`）
- Siren / Drowned Crew：**召唤站位**、**Mutiny / Anchorman 图标对齐**（2026-12-02 规则书点名未重审项）
- Siren 召唤姿态 support 占位（#845）
- 英雄 II/III 战斗技能、正式村庄入口、#874 威胁池：**未改**
- `geometryVerified` / `usable` / `runtimeReady`：**未翻**

## 验证

```bash
pnpm typecheck
pnpm --filter @ddbg/engine test packages/engine/tests/cove/bosses
```

（本 PR 草稿：**先不合入** `cove`。）