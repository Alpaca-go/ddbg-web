# Cove 板块 geometryVerified 签字（2026-12-02）

**状态**：草稿 PR，**先不合入**。权威几何正文：[Cove板块几何已填提案-2026-11-29-v3.md](./Cove板块几何已填提案-2026-11-29-v3.md)（Kyries 桌面 v3，非早期「已核准」副本）。

**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。仅翻转 `geometryVerified`；`usable` / `runtimeReady` / `geometryComplete` 保持停点。

## 示意图（letter-maps）

v3 引用的 `letter-maps/cove-01.png` … `cove-12.png` **未入库**（印刷 PNG 亦按 R-048 不提交）。本刀以 `buildCoveRoomTileGeometry` 逻辑层与 v3 区域表、邻接表逐面对照；**不发明像素 polygon**。07 号桌面示意图若仍标 B 容量 6，须先改图后再签——仓库无图可改，故 **07 保持未签**。

## 各板签字状态

| 号 | ID | geometryVerified | 数据与 v3 对齐 | 示意图 |
| --- | --- | --- | --- | --- |
| 01 | `room_tile:cove:01` | **true** | 9 区 A–I，邻接与部署同 v3 | 无入库图；逻辑层已对齐 |
| 02 | `room_tile:cove:02` | **true** | 同 v3 | 同上 |
| 03 | `room_tile:cove:03` | **true** | 同 v3 | 同上 |
| 04 | `room_tile:cove:04` | **true** | 11 区；右侧沙地–珊瑚–水塘不另拆（E/H/J 右段） | 同上 |
| 05 | `room_tile:cove:05` | **true** | H/I 容量 5；零容量 A、D | 同上 |
| 06 | `room_tile:cove:06` | **true** | 同 v3 | 同上 |
| 07 | `room_tile:cove:07` | **false** | 表 B=4、F–J 共边、无 B–D 已在 JSON | **未签**：待 letter-map `cove-07.png` 入库且 B 标 4 |
| 08 | `room_tile:cove:08` | **true** | G=3；G–J 共边、无 G–K；I–L/K–L 共边 | 同上 |
| 09 | `room_tile:cove:09` | **true** | D=6；中央 D 未切分 | 同上 |
| 10 | `room_tile:cove:10` | **true** | H=5；红星区字母 H（`printedSpecialAreas`）；J 为底 U 形 | 同上 |
| 11 | `room_tile:cove:11` | **true** | Kyries t66u 原签，本刀保持 | 同上 |
| 12 | `room_tile:cove:12` | **true** | 10 区 A–J；H=2；G/J 部署同 v3 补充 | 同上 |

## 已核表值（未改）

- 05 H / I = 5  
- 07 B = 4（执行层已写 4；签字等示意图）  
- 08 G = 3  
- 09 D = 6  
- 10 H = 5（Siren 红星区域 = H）

## 验证

见 PR 描述中的测试退出码（`pnpm test` 目标包、`pnpm typecheck`）。