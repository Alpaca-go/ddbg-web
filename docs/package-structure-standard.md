# 扩展包结构标准

2026-12-05 定稿。适用于 `packages/engine/src/{core,weald,cove,warrens}`、`packages/data/src/{core,weald,cove,warrens}` 及对应测试。目的：各包共用同一套“包 → 类型 → 模块”骨架，新增内容不再按开发批次另起目录。

## 基准

以 **Cove** 为基准。理由：

- Cove 是最近一轮显式结构整理（`28444333`、`c0e8ccc0`、`d9ff1206`、`67b04f3e`、`74c82527`）后的产物，包根只留入口文件，内容按类型归位。
- 与 [仓库布局](repo-layout.md) 和 [内容数据文件命名与结构规范](content-data-conventions.md) 一致：引擎规则放包内类型目录，通用机制放 `shared/`；数据构建器与 schema 按类型成对。
- Weald 在 2026-12-05 已对齐到同一骨架；Core 在 2026-12-05 去掉 `darkest/` 位置目录，改为按类型归位。

## 引擎层 `packages/engine/src/<pack>/`

包根只允许：

| 文件           | 用途                                               |
| -------------- | -------------------------------------------------- |
| `index.ts`     | 包入口：注册本包 Boss 脚本，导出本包目录           |
| `catalog.ts`   | 本包 Boss 身份与描述卡 ID 表                       |
| `mechanics.ts` | 本包开关、板块投影、零容量等机制（无此机制可不建） |

类型目录（存在该类型专属规则时才建，不预建空目录）：

`battle/`、`bosses/`、`curios/`、`hamlet/`、`heroes/`、`monsters/`、`quests/`、`rooms/`、`tiles/`、`trinkets/`。

- `bosses/` 根放 Boss 注册、调度、威胁与升幕入口；每个 Boss 一个 `<boss>/` 子目录。
- `quests/` 放本包牌堆重建（`quest-sources.ts`）和逐任务机制；旧存档的奇物／任务兼容也放这里，不单独建 `curios/`。
- `rooms/` 放房间效果与房间目录；板块目录与选板校验放 `tiles/`。
- 不允许按地点建目录（如 `core/darkest/`）。地点专属规则按它实现的类型归位，文件名保留地点前缀，例如 `core/quests/darkest-setup.ts`、`core/battle/darkest-finish-battle.ts`、`core/monsters/darkest-monster-support.ts`。
- 测试镜像源码：`packages/engine/tests/<pack>/<type>/...`。

## 数据层 `packages/data/src/<pack>/`

包根只允许：

| 文件               | 用途                                 |
| ------------------ | ------------------------------------ |
| `write.ts`         | 读写入口，经 `@ddbg/data/write` 导出 |
| `corebox.build.ts` | 仅核心盒：总构建入口                 |

类型目录：`bosses/`、`curios/`、`hamlet/`、`heroes/`、`monsters/`、`punchboard/`、`quests/`、`rooms/`、`tiles/`、`trinkets/`。

- 运行时 schema／读取函数用 `<name>.ts`，构建器用 `<name>.build.ts`，同目录成对。
- 跨类型的地点牌堆组合放 `quests/location-decks.ts`，不放包根。
- 测试镜像源码：`packages/data/tests/<pack>/<type>/...`。

## 命名

- 包内文件名不带包前缀（不写 `weald-` / `cove-` 前缀）；Boss 家族文件用 `<boss>-i-*`、`<boss>-higher-*`。
- 同类模块跨包同名：`boss-act-entry.ts`、`higher-boss-entries.ts`、`quest-sources.ts`、`room-catalog.ts`、`stygian-room-effects.ts`、`room-tile-catalog.ts`、`room-tile-selection.ts`。
- 数据构建器同名规则：`<type>/<name>.build.ts`；印刷校验只跑构建期时也带 `.build.ts`。
- ID 仍按 [ID 命名规范](id-naming-rules.md)，不因目录移动改变。

## 允许的差异

以下差异是内容或实现决定的，不为了目录对称而强行合并：

- 核心盒多 `heroes/`、`hamlet/`、`trinkets/` 数据，以及 `corebox.build.ts` 总构建入口。
- Cove 用集中式 Boss 调度与数据驱动房间效果目录；Weald 用逐 Boss 脚本与逐房模块。
- 某包没有对应机制时，不建空目录、不造空壳模块。

## 校验

`pnpm lint` 中的 `check-package-structure.mjs` 会检查：

- 四个引擎包和四个数据包的顶层目录／文件是否在允许清单内；
- 是否存在 `darkest/` 这类地点目录；
- 测试包顶层是否出现不允许的目录（数据包测试顶层亦不允许散落测试文件）；
- `src/` 内只允许 `.ts`（或 `README.md`），数据包只允许 `.ts` / `.build.ts` 后缀，不允许混入 `.json` 或非规范多点后缀；
- 扩展包内文件名不带包前缀（逐房板块与房间规则的 `<location>-NN-` 除外）；
- 数据层 `quests/` 具备逐任务 `pNNN-*.ts`、扩展 `tiles/` 具备 `room-tile-geometry.{ts,build.ts}` 与逐房 `<pack>-NN-*-room-tile.build.ts`、`bosses/` 下单 Boss 归入 `<boss>/` 子目录；
- 引擎层 `rooms/` 不使用 `battle-*` 命名（统一 `<location>-NN-<room>-battle.ts`）。

新增类型目录前先更新本文件与检查脚本。

## 迁移记录

- 2026-12-05：Core 引擎 `darkest/` 拆入 `battle/`、`monsters/`、`quests/`；新增 `core/index.ts`、`core/catalog.ts`；Core 测试同步按类型归位。
- 2026-12-05：Cove 数据 `location-decks.ts` 移入 `quests/`；Weald 引擎补 `tiles/`，数据 `tiles/room-tile*` 改为 `room-tile-geometry*`，`boss-print.build.ts` 归入 `bosses/`。
- 2026-12-06：Cove 与 Warrens 数据 `quests/` 拆出逐任务 `pNNN-*.ts`，`cove/quests/quest-cards.parse.ts` 改为 `quest-cards-parse.build.ts`；Weald `src/` 两份 `.json` 改为 `.ts`；Warrens `bosses/` 按 `<boss>/` 子目录归位，Cove `siren/` 拆出 `siren-higher.ts`；Cove 与 Warrens `tiles/` 拆出逐房 `<location>-NN-<room>-room-tile.build.ts` 并统一三扩展包 `room-tile-geometry.{ts,build.ts}` 与 `room-tile-geometry-helpers.build.ts`；Cove 引擎 `quests/` 与 `rooms/` 统一为 `pNNN-*` 与 `cove-NN-<room>-battle.ts`，清理各包引擎文件包前缀与数据测试镜像错位；`check-package-structure.mjs` 补齐二级目录与文件类型校验。
