# 仓库数据、测试与部署边界

## 一句话

**源码里的测试和 JSON 不需要“搬走”才能不部署；部署只上传 `deploy/web`（或 `apps/web/dist`），不要上传仓库根目录。**

## 四层数据

| 路径                                                 | 性质                                                          | 运行时要读 | 部署要带              |
| ---------------------------------------------------- | ------------------------------------------------------------- | ---------- | --------------------- |
| `packages/data/extract/**/*.json`                    | 从印刷 PDF/图片提取的源数据（raw/parsed）                     | 否         | 否                    |
| `packages/data/normalized/**/*.json`                 | 归一化后的游戏数据，由 `packages/data/src/**/*.build.ts` 生成 | **是**     | **是**（会被打进 JS） |
| `packages/data/tests/**`、`packages/engine/tests/**` | 逐卡/逐房间的黄金测试与审批测试                               | 否         | 否                    |
| `apps/web/src/**/*.test.tsx`、`apps/web/e2e/**`      | UI/卡图/沙盒测试与 Playwright 冒烟                            | 否         | 否                    |
| `apps/web/src/card-art/*.json`                       | 卡图与印刷面映射                                              | **是**     | **是**（会被打进 JS） |
| `apps/web/dist/`                                     | Vite 构建产物                                                 | **是**     | **是**                |
| `deploy/web/`                                        | 本仓库生成的干净部署目录                                      | **是**     | **是**                |

`normalized` 不能删：引擎和 Web 直接 import 这些 JSON；Vite 会把它们转成 JS 模块打进 `battle-catalogs` / `index` 等 chunk。`extract` 不是运行时数据，删除不会影响构建产物，但会失去重新生成 `normalized` 和审计卡面的能力。

## `src` 的两层分工

| 路径                     | 性质                                                          | 运行时                                                                      |
| ------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `packages/data/src/**`   | Zod schema、构建器（`*.build.ts`）、目录/池读取函数           | 部分是：schema 与目录读取会被引擎/Web import；构建器只用于生成 `normalized` |
| `packages/engine/src/**` | 纯 TypeScript 规则引擎：状态、命令、事件、Boss 脚本、存档回放 | 是                                                                          |

`packages/data/src` 里通常一个类型一对文件：`<name>.ts` 放 schema/类型/读取函数，
`<name>.build.ts` 放从 `extract/**` 构造规范化数据的构建器。不要把运行时状态或规则结算写进 `data`；
也不要把卡面 schema 或构建逻辑写进 `engine`。
核心盒、Weald 与 Cove 的文件写入入口位于各自包下的 `write.ts`。运行时共用的 schema 放在 `shared/`。
`@ddbg/data` 根入口供运行时使用，Node 文件读写由 `@ddbg/data/write` 提供。

九类内容的命名、字段与扩展接入约定见[内容数据文件命名与结构规范](content-data-conventions.md)。

### 普通卡牌、房间与板块

- 包内 `<type>.build.ts` 接收已读取的 raw / parsed 数据，完成印刷校验、核准数据应用和 schema 解析。运行时 schema 与读取函数放在同类型的普通 `.ts` 文件。
- 各类型按卡牌 ID 或印刷页维护核准表，已有页序与卡牌身份校验由构建器执行。数据表只含核准事实，纯数据表使用普通 `.ts`。
- 核心盒总构建在 `core/corebox.build.ts`。英雄、村庄卡牌和饰品构建按类型归位，核心与 Weald 共用怪物归一构建器。核心盒与 Weald 的 Boss 专属资料放在 `bosses/<boss>/`，同地点的聚合能力目录放在地点子目录。跨包 Curio schema、牌池，任务汇总、任务板匹配，以及怪物归一和效果类型位于 `shared/` 的对应类别。
- 核心盒与 Weald 的房间卡及 Stygian 替换放在各自的 `rooms/`。普通房与 Boss 房板块都归入各包的 `tiles/`。单房模块使用 `<location>-NN-<room>-room-tile.ts`／`.build.ts`，包级 schema、构建器和选择器保留功能名。
- 三个包的读写入口共用 JSON 文件读写，消费者仍从 `@ddbg/data/write` 使用各包写入入口。

### Web 数据入口

- `apps/web/src/battle/` 存放战斗页面、状态订阅与战斗目录类型。Vite 虚拟目录从已校验的数据对象生成，开发与构建共用目录构造函数。
- 出征准备与地牢沙盒共用已解析的核心房间、怪物池和饰品目录。实体与规则字段沿用引擎类型。
- 卡图表按 canonical ID 查找正式卡。只印刷、无正式卡实体的英雄 STAT 面通过 `rawId` 和 `face` 标识。

### 规则引擎目录

- 核心盒与各扩展包的专属规则放在对应包下。房间效果放 `rooms/`，专属入口及测试使用 `<location>-NN-<room>-<purpose>`。单张任务和怪物资料按印刷页加 `pNNN`，分别放在 `quests/` 和 `monsters/`。QuestMap schema、配对和探索休息数据由 `packages/data/src/shared/quests/` 共用。
- Cove 与 Weald 使用同一顶层结构：`catalog.ts`、`index.ts`、`mechanics.ts`，以及 `battle/`、`bosses/`、`monsters/`、`quests/`、`rooms/`、`tiles/`。三包（含 Core）的完整骨架、允许的目录与命名规则见下文[扩展包结构标准](#扩展包结构标准)；`pnpm lint` 会用 `check-package-structure.mjs` 校验。两包的 `bosses/` 均采用包根统一门面（`boss-deploy.ts`、`encounter.ts`、`monster-action.ts`、`hamlet.ts`、`boss-act-entry.ts`、`higher-boss-entries.ts`）加逐 Boss 子目录；牌堆重建各自放在 `<pack>/quests/quest-sources.ts`，共享入口只按地点分派。只在一包存在的机制不预建空目录，新增时按同一命名补在对应类型目录，不为了目录对称引入空壳模块。
- Boss 专属脚本、部署和结算集中在 `<pack>/bosses/<boss>/`。多个 Boss 共用的接口与调度保留在 `bosses/`。
- 可复用的状态结算原语留在 `shared/`。测试专用脚本和夹具放在 `packages/engine/tests/helpers/`。
- 遭遇命令从 `shared/dungeon/encounter.ts` 进入。轮次、回合起止、伤亡、技能记账分别在同目录的 `encounter-*` 模块。共享技能由 `shared/battle/battle-skill-flow.ts` 续接。地牢压力、探索骰和奇物行由 `shared/dungeon/dungeon-resolution.ts` 续接。需要继续上层操作时由调用方传入函数，状态和存档只保留数据。
- [模块依赖测试](../packages/engine/tests/shared/core/module-dependencies.test.ts)检查引擎内部相对路径的静态值导入和转出。纯类型依赖及动态加载不参与此检查。

### 英雄注解层（2026-11-26 定稿）

`packages/data/src/core/heroes/annotations/` 的每个 `hNN-*.ts` 只导出一个模块：

```ts
export const hNN = defineHeroModule({
  id: "hNN",
  hero: "...",
  entries: { status, range, shuffle, targetCount, effectKind, ... },
  fixes, // 没有逐卡修正时写 null
});
```

- 一个英雄一个文件、一个模块；数据表只放在 `entries`，不再单独 `export`。
- 所有 entry / fix key 用 canonical ID；不写 `switch (card.id)`、不写各英雄自己的 `assertX`。
- 共享 runner 在 `patch-helpers.ts`，要求每条记录的 ID 唯一命中一张卡，
  `assertCardMeta` 统一断言英雄 / 卡名 / 等级 / 页码 / 验证状态。
- `TARGET_COUNTS` / `EFFECT_KINDS` 已并入各英雄 `entries`；不要再新增跨英雄中央表。
- 每个模块都声明 `fixes`。有逐卡修正时声明修正表，其余模块用 `null`。18 个英雄模块都只声明数据。
- 验收：`normalized/**` 逐字节不变；`pnpm test` 全绿。

## 测试为什么单独放在 `tests/`

2026-11-25 的 P2–P7 重组把测试从 `src` 移出：

- `packages/engine/tests/**`、`packages/data/tests/**` 镜像各自 `src` 的目录结构；
- `apps/web/e2e/{core,weald,cove}/**` 按包分组（每包只保留关键路径冒烟），`apps/web/src` 内的测试保持就近；
- 两个包的 `tsconfig.json` 都要 `include: ["src", "tests"]`，否则搬出去的测试不会被 typecheck；
- Vitest 的 `include` 是 `packages/**/*.test.ts`，子目录仍会被收集。

测试文件不会被 Vite 打包：构建从 `apps/web/index.html` 出发，只追踪实际 import；测试没有被 import，所以不会进入 `dist/`。

## 移动文件时的注意事项（2026-11-25 经验）

`typecheck` 只能发现 **import 语句**里的路径错误；下面这些字符串路径错了不会报错，只会在运行时或 e2e 才暴露：

- `new URL("../x", import.meta.url)`（含模板字符串形式，且可能带 `:行号` 后缀）；
- 以字符串传给 `load()` / `read()` / `path.join(ROOT, ...)` 的路径；
- `playwright` 动态 `import("../../../packages/...")`；
- 测试里用 `ROOT` 常量拼出来的目录。

移动目录后要额外跑一遍 e2e 或至少 `pnpm test:e2e -- <相关 spec>`，并确认没有残留的 `packages/<pkg>/src/<旧路径>` 字面量。

## 部署

```bash
pnpm package:web
# 输出：deploy/web/
```

`package:web` 会：

1. 执行 `pnpm build`；
2. 复制 `apps/web/dist` 到 `deploy/web`；
3. 拒绝把 `*.test.ts(x)` 带进部署目录；
4. 打印文件数和体积。

部署平台只指向 `deploy/web`（或 `apps/web/dist`）。不要上传仓库根目录，也不要把 `packages/data/normalized` 作为静态文件单独上传——它已经在构建时打进 JS 了。

### 私有图片服务

开发服务器和 Vite 预览通过 `apps/web/card-art-cache-plugin.ts` 读取本地图片。`pnpm package:web` 不复制这些文件。只部署静态包时，卡面、技能图标和界面图片可能缺失。需要显示图片时，在私有部署环境中为以下同源路径配置只读静态映射，保留子目录结构。

| 请求路径             | 对应的私有目录                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/print-card-art/`   | `DDBG_PRINT_CARD_ART_CACHE`，默认 `.cache/print-card-art/`                                                                                                    |
| `/ddbg-assets-plus/` | `DDBG_ASSETS_PLUS_ROOT`，默认 `.cache/ddbg-assets-plus/`                                                                                                      |
| `/hero-skill-icons/` | `DDBG_HERO_SKILL_ICON_ROOT`，默认使用上行目录的 `hero/`                                                                                                       |
| `/campaign-art/`     | `DDBG_CAMPAIGN_ART_ROOT`，Windows 默认 `D:\DarkestDungeon_美术资产`，其他平台默认 `.cache/campaign-art/`，仅提供[别名表](../apps/web/campaign-art.ts)中的文件 |

表中的环境变量由 Vite 插件读取。替代素材目录未配置且缺少默认缓存时，Windows 沿用已有的 `D:/ddbg-assets plus`。技能图标优先使用与印刷图样核对过的界面素材，缺失时读取本地图标目录。显式指定 `DDBG_HERO_SKILL_ICON_ROOT` 后优先读取指定目录。缺少独立图标时可从对应技能卡中显示图标区域，破盾者优先使用印刷卡面。若指定的印刷缓存目录不存在或指向文件，且仓库内的默认目录存在，开发和预览服务会使用默认目录。有效的指定目录优先，不逐张混用两套图片。

开发和预览服务会自动响应 `/ddbg-art.json`。**独立静态部署**需在同源路径提供 `application/json` 文件，只将已映射的图源置为 `true`。下面的示例启用了印刷卡图和界面别名。

```json
{ "print": true, "campaign": true, "icons": false, "extras": false }
```

`icons` 对应 `/hero-skill-icons/`，`extras` 对应 `/ddbg-assets-plus/`。文件缺失、被首页 HTML 替代或请求超时时，网页使用文字与占位图。部署检查应覆盖这份清单、建队和任务卡。图片缺失应返回 404。不要公开整个素材目录、把本机路径写入清单或提交图片。

`pnpm art:prepare` 使用本机 Playwright Chromium 生成 `.cache/web-art/`。开发服务禁用图片缓存，Vite 预览支持私有条件请求。客户端通过 `?thumb=` 请求适合显示尺寸的版本，服务端根据 WebP 支持情况和源文件版本返回缩略图或原图。普通静态服务器可忽略该参数并直接提供授权原图。独立部署如需缩略图，应保留别名、查询参数、内容类型和 `Vary: Accept` 的语义。

发布新版时保留上一版带哈希的 JS 文件，避免已打开的战役在首次进入版图或启动回放 Worker 时加载失败。

## 如果部署包变大

优先检查：

- `apps/web/dist/assets/battle-catalogs-*.js`（战斗数据）
- `apps/web/dist/assets/index-*.js`（主包）
- 字体/图片等静态资源

不要通过删除 `normalized` JSON 或测试文件来减小包体；测试本来就不在包里，`normalized` 删了会缺卡。

---

## 扩展包结构标准

2026-12-05 定稿（2026-12-06 补齐二级目录与文件类型校验）。适用于 `packages/engine/src/{core,weald,cove,warrens}`、`packages/data/src/{core,weald,cove,warrens}` 及对应测试。目的：各包共用同一套“包 → 类型 → 模块”骨架，新增内容不再按开发批次另起目录。

### 引擎层 `packages/engine/src/<pack>/`

包根只允许：`index.ts`（包入口：注册本包 Boss 脚本、导出目录）、`catalog.ts`（Boss 身份与描述卡 ID 表）、`mechanics.ts`（本包开关/板块投影/零容量机制，无此机制可不建）。

类型目录（存在该类型专属规则时才建，不预建空目录）：`battle/`、`bosses/`、`curios/`、`hamlet/`、`heroes/`、`monsters/`、`quests/`、`rooms/`、`tiles/`、`trinkets/`。

- `bosses/` 根放 Boss 注册、调度、威胁与升幕入口；每个 Boss 一个 `<boss>/` 子目录。
- `quests/` 放本包牌堆重建（`quest-sources.ts`）和逐任务机制（单任务用 `pNNN-<任务名>*.ts`）；旧存档的奇物／任务兼容也放这里，不单独建 `curios/`。
- `rooms/` 放房间效果与房间目录（单房战斗用 `<location>-NN-<room>-battle.ts`，禁用 `battle-*`）；板块目录与选板校验放 `tiles/`。
- 不允许按地点建目录（如 `core/darkest/`）。地点专属规则按它实现的类型归位，文件名保留地点前缀。
- 测试镜像源码：`packages/engine/tests/<pack>/<type>/...`。

### 数据层 `packages/data/src/<pack>/`

包根只允许：`write.ts`（读写入口，经 `@ddbg/data/write` 导出）、`corebox.build.ts`（仅核心盒总构建入口）。

类型目录：`bosses/`、`curios/`、`hamlet/`、`heroes/`、`monsters/`、`punchboard/`、`quests/`、`rooms/`、`tiles/`、`trinkets/`。

- 运行时 schema／读取函数用 `<name>.ts`，构建器用 `<name>.build.ts`，同目录成对；`src/` 内只允许 `.ts`（或 `README.md`），不允许混入 `.json` 或非规范多点后缀。
- `quests/` 逐任务拆为 `pNNN-<任务名>.ts`，由 `quest-definitions.ts` 聚合；跨类型的地点牌堆组合放 `quests/location-decks.ts`。
- 扩展 `tiles/` 统一使用 `room-tile-geometry.{ts,build.ts}`、`room-tile-geometry-helpers.build.ts` 与逐房 `<pack>-NN-<room>-room-tile.build.ts`。
- `bosses/` 下单 Boss 归入 `<boss>/` 子目录；扩展包的每个 Boss 子目录统一使用 `<boss>.ts`、`<boss>-higher.ts` 与可选 `<boss>.build.ts`。
- 测试镜像源码：`packages/data/tests/<pack>/<type>/...`（包根不允许散落测试文件）。

### 命名与允许的差异

- 包内文件名不带包前缀（逐房板块与房间规则的 `<location>-NN-` 除外）；Boss 家族文件用 `<boss>-i-*`、`<boss>-higher-*`。
- 同类模块跨包同名：`boss-act-entry.ts`、`higher-boss-entries.ts`、`quest-sources.ts`、`room-catalog.ts`、`stygian-room-effects.ts`、`room-tile-catalog.ts`、`room-tile-selection.ts`。
- ID 仍按 [ID 命名规范](id-naming-rules.md)，不因目录移动改变。
- 允许内容或实现决定的差异：核心盒多 `heroes/`、`hamlet/`、`trinkets/` 与 `corebox.build.ts`；Cove 用数据驱动房间效果目录，Weald 用逐房模块；某包没有对应机制时不建空目录、不造空壳模块。

### 校验与迁移记录

`pnpm lint` 中的 `tools/pipeline/scripts/check-package-structure.mjs` 校验四包顶层目录／根文件、测试包顶层目录与散落文件、`src/` 文件类型与扩展包前缀、`quests/` 逐任务文件、`tiles/` 逐房板块与几何入口、`bosses/<boss>/` 子目录，以及 `engine/*/rooms/` 禁用 `battle-*`。新增类型目录前先更新本节与检查脚本。

- 2026-12-05：Core 引擎 `darkest/` 拆入 `battle/`、`monsters/`、`quests/`；Cove 数据 `location-decks.ts` 移入 `quests/`；Weald 引擎补 `tiles/`、数据 `tiles/room-tile*` 改为 `room-tile-geometry*`。
- 2026-12-06：Cove 与 Warrens 数据 `quests/` 拆出逐任务 `pNNN-*.ts`；`quest-cards.parse.ts` 改为 `quest-cards-parse.build.ts`；Weald `src/` 两份 `.json` 转为 `.ts`；Warrens `bosses/` 归入 `<boss>/` 并拆出 `<boss>-higher.ts`、Cove `siren/` 拆出 `siren-higher.ts`、Weald `bosses/<boss>/*-print.build.ts` 统一为 `<boss>.build.ts`；Cove 与 Warrens `tiles/` 拆出逐房板块并统一 `room-tile-geometry`；Cove 引擎 `quests/` 与 `rooms/` 对齐 `pNNN-*` 与 `cove-NN-<room>-battle.ts`；清理 `core/` 四个历史 re-export 壳、`room-distribution-expand.ts` 迁入 `shared/quests/`、`cove/monsters/monster-rulings.ts` 改为 `monster-rules.ts`，清理 `core-` 包前缀并补强 `check-package-structure.mjs`。
- 2026-12-07：Weald 引擎 `bosses/` 对齐 Cove 架构——合并 10 个逐 Boss 部署/结算文件为 `boss-deploy.ts`，新增 `encounter.ts`、`monster-action.ts`、`hamlet.ts` 门面，`hag/`、`pounder/`、`shrieker/` 各自收拢为 8 文件标准结构（`*-i`、`*-higher`、`*-i-content`、`*-higher-content`、`*-i-projection`、`*-combat-runtime`、专项 runtime、`*-shared`）。
- 2026-12-13：四包跨包对齐收拢——Warrens 3 张 Boss 房合入 `room.json`（移除 `boss_rooms.json` 与 `boss-rooms.build.ts`）、清理 Warrens 板块误带的 `necroticFungusAreas`、Weald 3 块 Boss 板块补入 `room_tile_geometry.json`（四包均达成 1:1 `room.json ↔ room_tile_geometry.json` 闭环）、`vvulf_higher.json` 补齐顶层 `combatReady` / `runtimeReady`、统一 `packages/data/src/write.ts` 与 `normalize.mjs`、补齐 Web 端 Warrens 板块名回退与桌面地点标签、新增 `engine/warrens/bosses/encounter.ts` 门面并将 `flesh-ii.ts` / `swine-prince-ii.ts` 重命名为 `*-higher.ts`。
- 2026-12-13（全三类深度统一）：同步 `warrens/punchboard.json` 为 `geometryVerified: true` / `pendingReview: []`；补齐 `engine/warrens/bosses/monster-action.ts` 并收口全部 `shared/` 对 Warrens Boss 的直连引用；`readDungeonExpeditionRegion` 迁入 `shared/dungeon/expedition-room-catalog.ts`、`loadWealdQuestSources()` 与 `tiles/room-tile-catalog.ts` 命名跨包统一；`warrens/bosses/print.ts` 改名 `boss-print.ts`（移除结构脚本特例）、补齐 Warrens 三组 Boss `*.build.ts` 并归位 Boss 房数据文件；清理 Cove 冗余 `room_tile_catalog.json`；全四包 14 名英雄立牌合流至 `hero-standee-print-art-map.json`；收紧 `engine/tests/<pack>/` 仅允许 `mechanics.test.ts` 置于包根并补齐镜像测试；Warrens 9 间普通房拆分为 `warrens-01`–`09-*-battle.ts`；Cove / Warrens 房间、Stygian、Boss 与立牌 schema 统一升级至 `v1` 并将 Warrens `verifiedEffect` 统一为 `reviewedEffect`（旧 v1 快照严格兼容）；29 份独立 `*_distribution.json` 全部并入各包 `quest_cards.json`；Cove `monster_*_higher.json` 并入 `monster_medium.json` / `monster_large.json`。
