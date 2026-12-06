# Cove 板块 geometryVerified 签字审阅（2026-12-02）

**状态**：草稿 PR [#877](https://github.com/Alpaca-go/ddbg-web/pull/877)，**先不合入**。权威几何正文：[cove-tile-geometry-proposal-2026-11-29-v3.md](./cove-tile-geometry-proposal-2026-11-29-v3.md)。

**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。

## 签字门栅（DDBG·规则书 / DDBG·开发）

`geometryVerified=true` **仅当**下列两项均满足：

1. **数据层**（`buildCoveRoomTileGeometry` 区域表、邻接、容量、部署）与 v3 正文一致；
2. **图谱**：入仓 `letter-maps/cove-NN.png` 与 v3 一致（R-048，不发明像素几何）。

上一轮草稿曾在无入库 letter-map 时仅按逻辑层对齐即签 01–06、08–12，**违约**；已按指令**撤回**该批新签。

**再签条件**：对应板块 letter-map 入仓、图谱与 v3 核对通过后，方可单独将该板 `geometryVerified` 翻为 true；`usable` / `runtimeReady` / `geometryComplete` 仍不在此刀翻开。

## 撤回执行（本轮）

| 号    | 撤回前（违约） | **撤回后（当前）**                              |
| ----- | -------------- | ----------------------------------------------- |
| 01–06 | true           | **false**                                       |
| 07    | false          | **false**（未签）                               |
| 08–10 | true           | **false**                                       |
| 11    | true           | **true**（tip 既有 Kyries t66u 签字，**保留**） |
| 12    | true           | **false**                                       |

全板 `usable=false`、`runtimeReady=false`、`geometryComplete=false` 未动。

## 各板 `geometryVerified` 终态

| 号    | geometryVerified | 数据层 v3                           | 图谱 letter-map                    |
| ----- | ---------------- | ----------------------------------- | ---------------------------------- |
| 01–06 | false            | 已录入（逻辑层）                    | **未入库**，待对齐后再签           |
| 07    | false            | B=4 等已录入                        | **未入库**；示意图 B 须标 4 后再签 |
| 08–10 | false            | 已录入（含 08 G=3、09 D=6、10 H=5） | **未入库**                         |
| 11    | **true**         | 已签                                | t66u 原签                          |
| 12    | false            | 已录入                              | **未入库**                         |

## 已核表值（本撤回未改）

05 H/I=5；07 B=4；08 G=3；09 D=6；10 H=5（红星区 H）；04 右侧沙地–珊瑚–水塘不另拆。

## 验证

见 PR 描述：几何构建测试与 Cove mechanics 相关退出码。
