# 本机印刷卡图（`.cache/print-card-art`）

正式桌面 UI 通过 `apps/web/src/card-art/*-print-art-map.json` 将引擎 id 映射到 PNG 相对路径，浏览器从 **`/print-card-art/`** 加载（Vite 将仓库根目录 `.cache/print-card-art` 挂到该前缀，目录 **gitignore，不入库**）。

## 准备步骤

1. 按 `tools/pipeline/scripts/export-print-card-art.mjs` 与各 `build-print-*-art-map.mjs` 从印刷 PDF 导出 PNG 到 `.cache/print-card-art/`（详细流水线与各类卡图映射规范见下文各节）。
2. 在仓库根执行 `pnpm install` 后 `pnpm dev`，确认 `http://localhost:8080/print-card-art/...` 能打开样例 PNG。
3. 无缓存时 UI 显示「无本地卡图」占位，不回退任何外部图源。TTS 对照路线已于 2026-11-23 移除：本地印刷 PDF 是美术资产的唯一真实来源。

## 本 PR 已接线的卡类（有 map 即尝试显示）

| 卡类                | 组件 / 入口                                                |
| ------------------- | ---------------------------------------------------------- |
| 英雄 STAT           | `HeroStatCardFace` · 左栏队伍、建队、详情、战斗站位/区域格 |
| 英雄技能            | `HeroSkillCardFace` · 建队选技能、战斗底栏手牌             |
| 怪物                | `MonsterCardFace` · 战斗站位、探索部署、详情               |
| 任务 / Curio / 饰品 | `CoreboxPrintCardFace`                                     |
| 房间 / QuestMap     | `RoomCardFace` / `ExplorationArtImage`                     |
| 村庄版图 / 建筑板块 | `TabletopRasterImage` + hamlet map                         |
| 英雄立牌（冲压）    | `StandeeToken` / `BattlePositionRaster`（STAT 缺图时回退） |
| Monster Stance 整板 | `MonsterStanceBoard`（非 compact 战斗沙盒）                |

### Stygian 房间卡面

探索卡图映射中的普通房间与 QuestMap 共 75 张，另收录 44 张 Stygian 替换卡。核心盒按 `packages/data/normalized/corebox/stygian_rooms.json` 的来源页对照遗迹与最暗地牢，三个地点包各有九张。房间编号和印刷页可能不同，最暗地牢 1 号房对应核心 Stygian 的第 10 页。构建映射时使用 `source.front`、`source.page` 和共享的三位页码文件名生成器。

运行时用当前规则实际选中的卡面查询 `lookupRoomCardArt`。探索区、地图角标、详情与放大图共用该面，底层房间和牌堆的身份保持不变。缺图时保留文字。可用 `node tools/pipeline/scripts/build-print-exploration-art-map.mjs` 重新生成映射，私有 PNG 始终留在本机缓存。验证见[卡面映射测试](../apps/web/tests/dungeon-sandbox/stygian-room-art.test.tsx)。

## 仍缺或未接

- 先攻牌背、苦难/美德/怪癖/疾病牌堆（刻意不在桌面展示）
- 部分扩展英雄仅 art-only STAT、技能效果未接线时仍显示卡图 + 文案提示
- 无 PNG 的 map 行：占位，不猜图

## 截图建议路径

有缓存时：`/?play=1` 走完建队 → 出征 → 遗迹房间战斗，对照战斗区站位四格与区域格内缩略卡图、左栏 STAT 缩略图。

---

## 印刷导出流水线与各类卡图规范（归并自 Phase 4 流水）

---

<!-- 来源：docs/phases/phase4/phase4-print-art-pipeline-2026-10-19.md -->

### Phase 4 · 印刷 PDF 卡图批处理管线

状态：**首刀**——本机可跑的导出脚本 + 文档；真实约 1.22 GB / 205 个 PDF 在 Kyries 桌面批跑，**美术 PNG 不入库**。

#### 为何本机跑

云端 Agent 无法挂载 `C:\Users\kyrie\Desktop\DARKEST DUNGEON EN_FILES`，也无私人 worker。仓库交付脚本、映射 schema 与极小自测 fixture；整批导出在 Kyries 本机执行。

#### 出血与裁切（R-048）

依据 [docs/plan.md](./plan.md) §印刷 PDF：

- **优先**使用 PDF **TrimBox**（裁切框 = 卡面）。
- 若仅有 MediaBox（Trim 与 Media 重合、无有效裁切框），从 MediaBox **四边内缩 3 mm**（PDF 用户空间：1 pt = 1/72 in，3 mm ≈ 8.504 pt）。
- **不发明**其它印刷几何。

实现：`tools/pipeline/print-card-art/ddbg_print_art/bleed.py`。

#### Old 路径后缀

路径段（不区分大小写，`-` / 空格归一为 `_`）为 `old`、`old_version`、`oldversion` 时，导出 PNG 基名加 **`_old`**（与 [en-files inventory](https://github.com/Alpaca-go/ddbg-web) 中 12 个 old PDF 一致）。

#### 依赖安装（一次性）

```bash
pip install -r tools/pipeline/print-card-art/requirements.txt
```

需要 **Python 3.10+** 与 **PyMuPDF**（`pip` 包名 `PyMuPDF`）。

#### 一条命令跑通

在仓库根目录：

```bash
node tools/pipeline/scripts/export-print-card-art.mjs \
  --input "C:\Users\kyrie\Desktop\DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art
```

等价的 Python 入口：

```bash
python3 tools/pipeline/print-card-art/run.py \
  --input "C:\Users\kyrie\Desktop\DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --dpi 200
```

可选：`--dpi 150`～`300`（默认 200）、`--limit 5` 冒烟、`--dry-run` 只分类不写 PNG。

##### 输出布局（均在 `--out` 下，已 gitignore）

| 路径                                     | 说明                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `manifest.csv`                           | 每页：PDF 相对路径、页码、品类、正反面、裁切方式、`png_rel`、文字摘要、`engine_id` |
| `png/*.png`                              | 按页导出的卡面图                                                                   |
| `maps/monster-medium-print-art-map.json` | 怪物中卡：页码 ↔ `packages/data` 引擎 id                                           |
| `maps/monster-large-print-art-map.json`  | 怪物大卡                                                                           |
| `maps/*-print-art-map.json`              | 其它品类 **scaffold**（已导出页列表，`engineId` 待补）                             |
| `run-meta.json`                          | 本次运行摘要                                                                       |

怪物与英雄技能 **Kyries 审阅 CSV** 已提升为 `apps/web/src/card-art/monster-print-art-map.json`、`hero-skill-print-art-map.json`（见 [phase4-print-monster-art-map-2026-10-19.md](./print-card-art-local.md)、[phase4-print-hero-skill-art-map-2026-10-19.md](./print-card-art-local.md)）；亦可从 `maps/*-print-art-map.json` 手工对照。战斗 UI 怪物与英雄技能 Face 仅 `/print-card-art/png/…`（无 TTS 回退）。

#### 运行时 UI 与对照源

- **运行时**：怪物、英雄技能、探索（房间牌 / QuestMap / 房间代币）、Monster Stance 整板、八英雄立牌等均仅印刷 PNG + `*-print-art-map.json`；失败 → 占位，**不回退任何外部图源**。
- **TTS 对照工具已于 2026-11-23 移除**：`hero-skill-face-map.json`、`build-tts-hero-skill-face-map.mjs`、`build-tts-battle-position-art-map.mjs`、`cache-tts-card-art.mjs`、`build-tts-exploration-art-map.mjs` 均已删除；`pnpm dev` 的 Vite 插件只挂载 `/print-card-art/`。本地印刷 PDF 是美术资产的唯一真实来源。

#### 对照源

| 用途                  | 路径                                                             |
| --------------------- | ---------------------------------------------------------------- |
| 引擎卡牌 id           | `packages/data/normalized/corebox/*.json`                        |
| 页码 / 卡名（提取侧） | `packages/data/extract/corebox/parsed/`（与 extract-print 同源） |
| 印刷裁片              | `.cache/print-card-art/png/`（本地，不入库）                     |

怪物映射逻辑：印刷 FRONT/BACK **页码**与 normalized `pages` 对齐；页内文字与 `name` 不一致时写入 map `pending`。

#### 与 extract-print 的分工

| 工具                             | 目的                                                                  |
| -------------------------------- | --------------------------------------------------------------------- |
| `tools/pipeline/extract-print/`  | 卡面**文字 / 图标位置** → `packages/data/extract`（已入库结构化数据） |
| `tools/pipeline/print-card-art/` | **整页 raster** + 卡图路径映射（不进 CI，依赖本机 PDF）               |

#### 本机一键导出

依赖：`pip install -r tools/pipeline/print-card-art/requirements.txt`。Windows 建议设置 `DDBG_PYTHON` 或确保 `py -3` 可用（脚本会跳过 Microsoft Store 的 `python3` 占位别名）。

在仓库根目录，将 `--input` 换成本机 `DARKEST DUNGEON EN_FILES` 路径（须含 `DARKEST_DUNGEON_PRINT_EN_WAVE *` / `MASTER_WEBBER_EN`；默认跳过 `中文版`、`tmp` 与 zip）：

```bash
### 串联：整批 PDF → 房间代币 → 英雄立牌 → Curio/Trinket/Quest TrimBox → Monster Stance map → map 引用检查
node tools/pipeline/scripts/export-print-all.mjs \
  --input "C:\Users\kyrie\Desktop\DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art
```

分步（与 `export-print-all.mjs` 相同顺序）：

```bash
node tools/pipeline/scripts/export-print-card-art.mjs --input "<EN_FILES>" --out .cache/print-card-art --dpi 200
node tools/pipeline/scripts/export-print-room-tokens.mjs --input "<EN_FILES>" --out .cache/print-card-art --dpi 300
node tools/pipeline/scripts/export-print-hero-standees.mjs --input "<EN_FILES>" --out .cache/print-card-art --dpi 300
node tools/pipeline/scripts/export-print-corebox-trim-decks.mjs --input "<EN_FILES>" --out .cache/print-card-art --dpi 200
node tools/pipeline/scripts/build-print-monster-stance-art-map.mjs --manifest .cache/print-card-art/manifest.csv
node tools/pipeline/scripts/check-print-art-map-refs.mjs --cache .cache/print-card-art
```

审阅 CSV / 提升 Web map（怪物、英雄技能、探索等）仍用既有 `build-print-*-art-map.mjs`；见各 `docs/phase4-print-*` 文档。

#### 自测（无真实印刷 PDF）

```bash
PYTHONPATH=tools/pipeline/print-card-art \
  python3 -m unittest discover -s tools/pipeline/print-card-art/tests -p 'test_*.py'
```

#### 待确认 / pending

- 扩展包 PDF（Warrens / Cove / Weald 等）品类规则与引擎 id 表尚未全接。
- 其它品类（房间牌 BACK 等）需按 FRONT 页序与引擎 id 对齐的专用匹配器（部分仍为 scaffold）。
- Boss / Stygian / 板块 / 骰子网等是否纳入卡图 UI 另开主题。
- 确认后由 Kyries 批跑并 PR 提交 `apps/web/src/card-art/*-print-art-map.json`（仍无 PNG 二进制）。

#### 范围外

- 不改规则引擎玩法；不进 Phase 5。
- R-048 效果图标切图、单卡内多区域切格（非整页）不在本刀。

---

<!-- 来源：docs/phases/phase4/phase4-print-curio-trinket-quest-art-2026-10-20.md -->

### Phase 4 · Curio / Trinket / Quest 印刷卡面

状态：**首刀**——核心盒三类探索/战役卡按每页整页 TrimBox 导出 PNG；Web UI 优先显示印刷图，无本地缓存时保留原有文字与占位。

#### 几何依据（R-048）

| 类别    | PDF（`02_DD_CARDS_COREBOX/`）                                       | 页数  | TrimBox（pt）               |
| ------- | ------------------------------------------------------------------- | ----- | --------------------------- |
| Curio   | `DD_EN_COREBOX_CARDS_63x88_CURIO_FRONT_V2.pdf` / `…_CURIO_BACK.pdf` | 24+24 | 178.58×249.45，原点 (21,21) |
| Trinket | `DD_EN_COREBOX_CARDS_44x68_TRINKETS_FRONT.pdf` / `…_BACK.pdf`       | 38+38 | 192.76×124.72（横版整卡）   |
| Quest   | `DD_EN_COREBOX_CARDS_70_120_quests_FRONT.pdf` / `…_BACK.pdf`        | 19+19 | 198.43×340.16               |

第 **n** 页对应引擎 id `curio:p0nn` / `trinket:p0nn` / `quest:p0nn`。Quest：**19 页全部进 map**（`status: enabled` 五张 + `status: art-only` 十四张）；任务选择与任务池仍只来自 `basic-quests.ts` 五张。

饰品背面：`back_level` I → BACK 第 1–14 页，II → 15–26，III → 27–38（与正面同页码）。

#### 本机导出

```bash
pip install -r tools/pipeline/print-card-art/requirements.txt

node tools/pipeline/scripts/export-print-corebox-trim-decks.mjs \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --dpi 200

node tools/pipeline/scripts/build-print-curio-art-map.mjs
node tools/pipeline/scripts/build-print-trinket-art-map.mjs
node tools/pipeline/scripts/build-print-quest-art-map.mjs
```

输出（gitignore）：`.cache/print-card-art/png/*` 与 `corebox-trim-deck-export.json`。

已入库映射：

- `apps/web/src/card-art/curio-print-art-map.json`
- `apps/web/src/card-art/trinket-print-art-map.json`
- `apps/web/src/card-art/quest-print-art-map.json`

#### UI 接线

- `CoreboxPrintCardFace` + `resolve-print-{curio,trinket,quest}-art.ts`
- 地牢 Curio 面板、携带饰品、游商陈列、任务开局选卡
- 仅 `/print-card-art/…`；缺失 PNG →「无本地卡图」+ 原有中文/英文说明

#### 测试

- Python：`python3 -m unittest discover -s tools/pipeline/print-card-art/tests`
- Web：`resolve-print-curio-art.test.ts`、`resolve-print-trinket-art.test.ts`、`resolve-print-quest-art.test.ts`

#### Quest art-only 十四页（Kyries 2026-10-20）

裁定：`quest:p004`–`p006`、`p009`–`p019` **只接印刷卡图**，不启用任务规则（改 `basic-quests.ts` / 引擎属另 PR）。

| 页   | 标题（等级 / 休息点）                      |
| ---- | ------------------------------------------ |
| p004 | Dem Bones（I / 8）                         |
| p005 | Rising Threat（I / 12）                    |
| p006 | Disruption（II / 12）                      |
| p009 | Break Them（II / 8）                       |
| p010 | Purify the Fountains（II / 12）            |
| p011 | Warm Up the Halls（III / 4）               |
| p012 | Forward Camps（III / 8）                   |
| p013 | They Are Back（III / 8）                   |
| p014 | Creeping Darkness（III / 8）               |
| p015 | The Threat is Real（III / 8）              |
| p016 | We Are The Flame（Darkest Dungeon / 20）   |
| p017 | Light the Way（Darkest Dungeon / 20）      |
| p018 | Belly of the Beast（Darkest Dungeon / 20） |
| p019 | Face the Threat!（Boss / 12）              |

`build-print-quest-art-map.mjs` 用 `ART_ONLY_QUEST_IDS` 与 `ENABLED_QUEST_IDS` 分列；`pendingConfirmation` 已清空。

#### 待确认

- Curio / Trinket 卡面效果图标语义仍按 R-048 与既有数据停点；本切片只接美术 raster。
- 上述 14 张 Quest 的**规则启用**（特殊规则、房间分布、战役等级池）仍待后续 PR。

---

<!-- 来源：docs/phases/phase4/phase4-print-hamlet-art-2026-10-20.md -->

### Phase 4 · 村庄版图与建筑升级板印刷素材

状态：**村庄版图**自动 TrimBox 导出；**建筑 II/III 升级板**由 Kyries **手裁 PNG**（无自动裁切 pipeline）。

**2026-11-26 本机补齐**：村庄正面重新按 FRONT p1 的 TrimBox 导出，14 张升级板取自核心盒 `DD_EN_COREBOX_PUNCHBOARD_300x300_FRONT.pdf` p1，沿印刷刀线裁切并按标题方向转正。带 `--include-manual` 的印刷卡图引用校验通过。

#### 几何依据（R-048）

| 部件                       | 来源                                                       | 说明                                                                     |
| -------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| **HB** 村庄版图正面        | `DD_EN_COREBOX_BOARD_Hamlet_FRONT.pdf`                     | TrimBox **841.89×476.22 pt**，原点 **(56.69, 56.69)**                    |
| **BLD** 建筑 II/III 升级板 | `.cache/print-card-art/manual/hamlet-building-tiles/*.png` | Kyries 手裁；`buildingId` 对齐 engine `upgradableBuildings`（camelCase） |

##### 手裁文件命名与位置

目录（gitignore，相对印刷缓存根）：

`.cache/print-card-art/manual/hamlet-building-tiles/`

文件名：`{buildingId}-{ii|iii}.png`

| buildingId  | 等级 II              | 等级 III              |
| ----------- | -------------------- | --------------------- |
| abbey       | `abbey-ii.png`       | `abbey-iii.png`       |
| tavern      | `tavern-ii.png`      | `tavern-iii.png`      |
| sanitarium  | `sanitarium-ii.png`  | `sanitarium-iii.png`  |
| survivalist | `survivalist-ii.png` | `survivalist-iii.png` |
| stagecoach  | `stagecoach-ii.png`  | `stagecoach-iii.png`  |
| blacksmith  | `blacksmith-ii.png`  | `blacksmith-iii.png`  |
| nomadWagon  | `nomadWagon-ii.png`  | `nomadWagon-iii.png`  |

- PNG **正向朝上**（文字可读方向）。
- **透明背景可选**。
- Web 经 `/print-card-art/manual/...` 读取；缺文件时 UI 回退文字/占位（见 `resolveHamletBuildingTileArt`）。

#### 本机导出（仅村庄版图）

```bash
pip install -r tools/pipeline/print-card-art/requirements.txt

node tools/pipeline/scripts/export-print-hamlet-board.mjs \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --dpi 200

node tools/pipeline/scripts/build-print-hamlet-board-art-map.mjs
```

输出（gitignore）：`.cache/print-card-art/png/hamlet-board-front.png`、`hamlet-board-export.json`。

已入库映射：

- `apps/web/src/card-art/hamlet-board-print-art-map.json`
- `apps/web/src/card-art/hamlet-building-tile-print-art-map.json`（仅路径约定，不含 PNG）

#### 测试

- Python：`python3 -m unittest discover -s tools/pipeline/print-card-art/tests`
- Web：`resolve-print-hamlet-board-art.test.ts`、`resolve-print-hamlet-building-tile-art.test.ts`

#### 待确认

- Hamlet 版图 **背面** 出血不同，本切片不导出。

---

<!-- 来源：docs/phases/phase4/phase4-print-hero-skill-art-map-2026-10-19.md -->

### Phase 4 · 印刷英雄技能卡图映射与战斗 UI

状态：**已入库 JSON 映射** + 编队/战斗 UI 优先展示印刷 PNG；二进制仍在本机 `.cache/print-card-art/`。

#### CSV 来源

| 项       | 值                                                                                |
| -------- | --------------------------------------------------------------------------------- |
| 审阅文件 | `tools/pipeline/print-card-art/fixtures/print-hero-skill-review-ok-all.csv`       |
| 行数     | 231 条 `verdict=ok`（与 `packages/data/normalized/corebox/hero_skill.json` 一致） |
| 生成脚本 | `node tools/pipeline/scripts/build-print-hero-skill-art-map.mjs`                  |
| 入库产物 | `apps/web/src/card-art/hero-skill-print-art-map.json`                             |

Kyries 在印刷导出 manifest 上人工核对 **SKILLS_FRONT** 页序；引擎 id 形态 `hero_skill:pNNN` 与 normalized `pages` 对齐。

#### 本机缓存依赖

1. 安装 Python 依赖并导出（见 [phase4-print-art-pipeline-2026-10-19.md](./print-card-art-local.md)）：

   ```bash
   node tools/pipeline/scripts/export-print-card-art.mjs \
     --input "/path/to/DARKEST DUNGEON EN_FILES" \
     --out .cache/print-card-art
   ```

2. 开发服务器通过 Vite 插件提供 `GET /print-card-art/png/…`（目录默认 `<repo>/.cache/print-card-art`，可用 `DDBG_PRINT_CARD_ART_CACHE` 覆盖）。

未导出时 UI 显示「无本地卡图」占位，**不影响**规则与战斗逻辑。

#### UI 展示策略

| 顺序 | 来源     | 条件                                                                                        |
| ---- | -------- | ------------------------------------------------------------------------------------------- |
| 1    | 印刷 PNG | `hero-skill-print-art-map.json` 含 `engineId`，且本地缓存存在对应 `pngRel`                  |
| 2    | 占位     | 无映射行、未导出 PNG，或运行时加载失败（**不**回退 TTS Workshop atlas；与怪物卡面策略一致） |

组件：`CardFace`（编队起始技能、`BattleView` / 地牢沙盒技能行）。

解析：`resolve-print-hero-skill-art.ts`（lookup + `/print-card-art/…` URL）。

#### R-048

整页 raster 的 TrimBox / 3 mm bleed 由 `tools/pipeline/print-card-art` 导出阶段处理；Web 只引用已导出的 PNG，不在 UI 层发明裁切。

#### 试玩路径

1. `pnpm install` → `pnpm dev`
2. `/?phase=3&play=1` 编队或进入战斗沙盒
3. 技能缩略图 / 手牌行应出现印刷卡面（需本机已导出 PNG）

#### 未覆盖引擎 id

本批 CSV 覆盖 normalized **全部 231** 张核心盒 `hero_skill`；`uncoveredEngineIds` 为空。

#### 范围外

- 不改规则数值与引擎行为；不进 Phase 5。
- 英雄技能 BACK 面、效果图标切格仍不在本刀。
- 探索与战斗站位美术见印刷 map（`phase4-exploration-art-2026-10-19.md`（见 Git 历史）、[phase4-print-monster-stance-art-2026-10-19.md](./print-card-art-local.md)、[phase4-print-hero-standee-art-2026-10-20.md](./print-card-art-local.md)）；运行时无 TTS 回退。

#### 历史 TTS 映射（已移除）

2026-11-23 起 TTS 不再作为美术核对参照：`hero-skill-face-map.json`、`build-tts-hero-skill-face-map.mjs`、`cache-tts-card-art.mjs` 已删除。本地印刷 PDF 是美术资产的唯一真实来源，建图只走 `build-print-hero-skill-art-map.mjs`。

---

<!-- 来源：docs/phases/phase4/phase4-print-hero-standee-art-2026-10-20.md -->

### 战斗站位：八英雄印刷哥特拱门立牌

状态：**已接线**——站位轨道实体芯片显示 `DD_EN_THE_DARKEST_HEROES_PUNCHBOARD` FRONT p1–p2 按 Rubine 刀线 bbox（177.83×237.09 pt，R-048）导出的 PNG；**不回退** TTS `hero-token-*` / `/tts-card-art/`。

#### 形状与来源

- 印刷件为**拱门立牌面板**（刀线路径 bbox 为竖长矩形），不是 TTS `Custom_Token` 常见圆形裁切。
- **主源**：`DD_EN_THE_DARKEST_HEROES_PUNCHBOARD_{FRONT,BACK}.pdf`；formal8 在 FRONT p1（六人）+ p2（Occultist、Plague Doctor）。
- **次源**：`DD_EN_COREBOX_PUNCHBOARD_300x300` p3 仅对照；Hellion Rubine 子路径不完整，**不用于正式导出**。
- DH 每页另有 UNLABELED 刀线槽（疑似扩展英雄）——本次不映射，见 map `pendingConfirmation`。

#### 本机导出

```bash
pip install -r tools/pipeline/print-card-art/requirements.txt

node tools/pipeline/scripts/export-print-hero-standees.mjs \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art

### 可选：同时导出 BACK 面
node tools/pipeline/scripts/export-print-hero-standees.mjs \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --faces front,back

node tools/pipeline/scripts/build-print-hero-standee-art-map.mjs \
  --export .cache/print-card-art/hero-standee-export.json
```

导出默认对页面内容流做 `/CS0 CS 1 SCN` → `0 SCN` 补丁以隐藏品红刀线（`--keep-separation` 可保留）。几何：检测 path bbox 宽 177.83、高 237.09 pt 的 Rubine 描边，clip 使用 `inset_diecut_clip`（与房间代币同类思路、不同常量）。

产物：

- `.cache/print-card-art/png/{hero}-front.png`（及可选 `-back.png`）
- `.cache/print-card-art/hero-standee-export.json`

Web 映射（已提交或由上一步再生）：`apps/web/src/card-art/hero-standee-print-art-map.json`（`ddbg.print-hero-standee-art-map.v1`）。

Vite 经 `DDBG_PRINT_CARD_ART_CACHE` 或默认 `.cache/print-card-art` 提供 `/print-card-art/png/…`。

#### 待确认

- FRONT / BACK 栅格是否同图（试导出 SHA 不同，需目视）。
- 刀线 bbox inset 与实物拱顶 bleed 差异。
- TTS 圆形 token 是否仅为同一立绘的圆裁（不影响本 UI：全 bbox、不圆裁）。

#### 相关

- 站位板底图：[phase4-print-monster-stance-art-2026-10-19.md](./print-card-art-local.md)
- 房间代币 Rubine 小圆牌：[phase4-print-room-token-art-2026-10-19.md](./print-card-art-local.md)

---

<!-- 来源：docs/phases/phase4/phase4-print-monster-art-map-2026-10-19.md -->

### Phase 4 · 印刷怪物卡图映射与战斗 UI

状态：**已入库 JSON 映射** + 战斗试玩优先展示印刷 PNG；二进制仍在本机 `.cache/print-card-art/`。

#### CSV 来源

| 项       | 值                                                                              |
| -------- | ------------------------------------------------------------------------------- |
| 审阅文件 | `tools/pipeline/print-card-art/fixtures/print-monster-review-ok-fixed-p021.csv` |
| 行数     | 72 条 `verdict=ok`（表头除外共 73 行）                                          |
| 生成脚本 | `node tools/pipeline/scripts/build-print-monster-art-map.mjs`                   |
| 入库产物 | `apps/web/src/card-art/monster-print-art-map.json`                              |

Kyries 在印刷导出 manifest 上人工核对；本批仅包含核心盒 **monster_medium**（52）+ **monster_large**（20）。

##### p021 修正

`monsters_medium` FRONT **第 21 页**在自动匹配阶段曾与其它 Cultist 行混淆；审阅 CSV 将 `monster_medium:p021`（Cultist Acolyte I）固定为 `…_p021.png`，与 normalized `pages` 21–23 一致。

#### 本机缓存依赖

1. 安装 Python 依赖并导出（见 [phase4-print-art-pipeline-2026-10-19.md](./print-card-art-local.md)）：

   ```bash
   node tools/pipeline/scripts/export-print-card-art.mjs \
     --input "/path/to/DARKEST DUNGEON EN_FILES" \
     --out .cache/print-card-art
   ```

2. 开发服务器通过 Vite 插件提供 `GET /print-card-art/png/…`（目录默认 `<repo>/.cache/print-card-art`，可用 `DDBG_PRINT_CARD_ART_CACHE` 覆盖）。

未导出时 UI 显示「无卡图」占位，**不影响**规则与战斗逻辑。

#### UI 展示策略

| 顺序 | 来源     | 条件                                                                                       |
| ---- | -------- | ------------------------------------------------------------------------------------------ |
| 1    | 印刷 PNG | `monster-print-art-map.json` 含 `engineId`，且本地缓存存在对应 `pngRel`                    |
| 2    | 占位     | 无映射行、未导出 PNG，或运行时加载失败（**不**回退 TTS；Kyries 定调统一印刷稿，#252 已关） |

组件：`MonsterCardFace`（`BattleStanceTrack` 怪物 chip、`BattleView` 怪物回合侧栏）。

英雄技能卡面已切印刷（见 [phase4-print-hero-skill-art-map-2026-10-19.md](./print-card-art-local.md)）；探索房间牌、QuestMap、房间代币见 [phase4-print-exploration-art-map-2026-10-19.md](./print-card-art-local.md) 与 [phase4-print-room-token-art-2026-10-19.md](./print-card-art-local.md)；战斗站位见印刷 Monster Stance / 英雄立牌 map。怪物与英雄技能 Face **仅**认印刷映射与 `pngRel`（无 TTS 回退）。

#### R-048

整页 raster 的 TrimBox / 3 mm bleed 由 `tools/pipeline/print-card-art` 导出阶段处理；Web 只引用已导出的 PNG，不在 UI 层发明裁切。

#### 试玩路径

1. `pnpm install` → `pnpm dev`
2. 打开战斗沙盒（或地牢战斗入口），布置含骨兵/骨贵族等怪物
3. 站位轨道上怪物 chip 与怪物行动侧栏应出现印刷卡面（需本机已导出 PNG）

#### ADD_014 别名（2026-10-20 Kyries）

`monster_medium` normalized 含 ADD_014 补页 2 张（Perfect / Imperfect Reflection），与基础版同名、正面文字相同，仅怪物标记颜色小图标不同；TrimBox 均为 198.425×340.157 pt（见 `packages/data/extract/corebox/reports/reconciliation.md`）。ADD_014 不进当前怪物池（`phase3-monster-pool-2026-10-12.md`（见 Git 历史））。

**不单独导出 ADD PDF**；`build-print-monster-art-map.mjs` 的 `PRINT_MONSTER_ART_ALIASES` 将：

| 引擎 id                       | 复用基础 id           | 印刷 PNG            |
| ----------------------------- | --------------------- | ------------------- |
| `monster_medium:ADD_014:p001` | `monster_medium:p106` | 同 p106 `chosenPng` |
| `monster_medium:ADD_014:p003` | `monster_medium:p109` | 同 p109 `chosenPng` |

入库后 `uncoveredEngineIds` 为空（含 `monster_large` 20/20 CSV 行）。

#### 范围外

- 不改规则数值与引擎行为；不进 Phase 5。
- 怪物 BACK 面、技能条内图标切格仍不在本刀。

---

<!-- 来源：docs/phases/phase4/phase4-print-monster-stance-art-2026-10-19.md -->

### Phase 4 · 战斗站位板印刷整板（Monster Stance）

状态：**已接线**——战斗界面英雄/怪物四格站位轨道以印刷 `DD_COREBOX_BOARD_Monster_Stance_FRONT.pdf`（及 BACK 映射）TrimBox 整页 PNG 为底图；四姿态列用 UI 叠层高亮与实体芯片，**不**裁切色条、**不**回退 TTS `stance-color-tile-*`。八英雄立牌走印刷 DH 冲压板（见 [phase4-print-hero-standee-art-2026-10-20.md](./print-card-art-local.md)）。

#### 为何整板（R-048）

印刷 Monster Stance 页为单张位图 + 整板品红 TrimBox；**没有**独立色条刀线或可分 Image XObject。从整板等分裁四条色条属于自创几何，违反 R-048。Kyries 2026-10-19 拍板采用「整板展示 + CSS 列叠层」方案。

#### 数据与脚本

| 产物                                                                       | 说明                                                                                                                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/card-art/monster-stance-print-art-map.json`                  | schema `ddbg.print-monster-stance-art-map.v1`；`boards[]` 正/反 `pngRel`；`stanceSlots[]` 仅中文标签与 rank（无裁切坐标） |
| `tools/pipeline/scripts/build-print-monster-stance-art-map.mjs`            | 从 manifest CSV 筛选 `Monster_Stance` + `crop_method=trimbox`                                                             |
| `tools/pipeline/print-card-art/fixtures/print-monster-stance-manifest.csv` | CI/无 PDF 环境用片段；本机可用导出后的 `.cache/print-card-art/manifest.csv`                                               |

重建 map（仓库根目录）：

```bash
### _fixture（无真实导出时）
node tools/pipeline/scripts/build-print-monster-stance-art-map.mjs

### 本机已 export 后
node tools/pipeline/scripts/build-print-monster-stance-art-map.mjs \
  --manifest .cache/print-card-art/manifest.csv
```

印刷 PNG 不入库；Vite 从 `DDBG_PRINT_CARD_ART_CACHE` 或 `.cache/print-card-art` 提供 `/print-card-art/png/…`。

#### 去 TTS 范围

- **移除**：运行时 `stance-color-tile-*`、`battle-position-art-map.json` 内 `colorTiles` / `stanceSlots` 色条绑定；`cache-tts-card-art.mjs` 不再下载 Color Room Tiles。
- **英雄立牌**：`hero-standee-print-art-map.json`（印刷 DH Rubine bbox）；已移除 TTS `battle-position-art-map.json`。

#### UI

- `BattleStanceTrack` → `MonsterStanceBoard`：整板 `<img>` + 四列网格；有实体时列边框高亮。
- 无本地 PNG：占位文案「无本地站位板图」，**不**回退 TTS 色条。

#### 待确认

见 `monster-stance-print-art-map.json` 的 `pendingConfirmation`（英雄列暂共用 Monster Stance 底图、大型怪占格无印刷条等）。

#### 范围外

Hero Dashboard 印刷板、战斗 Room Tile 板块、引擎规则与存档语义。

---

<!-- 来源：docs/phases/phase4/phase4-print-room-token-art-2026-10-19.md -->

### Phase 4 · 房间代币印刷导出（冲压板 Rubine 刀线）

状态：**首刀**——按可证刀线从核心盒冲压板 p3 导出单枚 PNG；Web UI 仅认印刷缓存，不再回退 TTS `token-*`。

#### 几何依据（R-048）

- PDF：`DD_EN_COREBOX_PUNCHBOARD_200x300_BACK_V2.pdf` / `FRONT_V2.pdf` 第 **3** 页（`Old_version` 同签名，优先 V2）。
- 刀线：专色 **PANTONE Rubine Red C** 描边的圆角方形，边长约 **61.37 pt**；正/反各 **21** 条（7 种图案 ×3）。
- 出血垫底：页面路径中的填充圆盘约 **82.2 pt**（可选 `--crop bleed`），非等分网格。
- 同页下方 **76.54 pt**、无 Rubine 刀线的筹码格**不是**房间代币，导出逻辑按边长过滤排除。

实现：`tools/pipeline/print-card-art/ddbg_print_art/diecut.py`、`room_tokens.py`。

#### kind ↔ 印刷图案

| kind      | 揭示面 Image XObject (V2) | 说明                                                      |
| --------- | ------------------------- | --------------------------------------------------------- |
| treasure  | xref 163                  | 开盖宝箱                                                  |
| objective | xref 165                  | 绳绑卷轴                                                  |
| empty     | xref 167                  | 空房                                                      |
| dark      | xref 169                  | 火把                                                      |
| curio     | xref 171                  | 圣杯                                                      |
| trap      | xref 173                  | 橙蛛网                                                    |
| lair      | xref 175                  | 红战士剪影                                                |
| door      | xref 192（正面共用）      | 未揭示石门（map 保留，当前 QuestMap UI 未揭示格仍用文字） |

引擎 kind 键：`curio` / `dark` / `empty` / `lair` / `objective` / `trap` / `treasure`。

#### 本机导出

```bash
pip install -r tools/pipeline/print-card-art/requirements.txt

node tools/pipeline/scripts/export-print-room-tokens.mjs \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --dpi 300

node tools/pipeline/scripts/build-print-room-token-art-map.mjs \
  --export .cache/print-card-art/room-token-export.json
```

等价 Python：

```bash
python3 tools/pipeline/print-card-art/export_room_tokens.py \
  --input "/path/to/DARKEST DUNGEON EN_FILES" \
  --out .cache/print-card-art \
  --dpi 300
```

输出（gitignore）：

- `.cache/print-card-art/png/room-token-{kind}_revealed.png`（7 张）
- `.cache/print-card-art/png/room-token-door_unrevealed.png`
- `.cache/print-card-art/room-token-export.json`（导出清单）

已入库映射：`apps/web/src/card-art/room-token-print-art-map.json`（`pngRel` 与上表文件名一致）。

栅格化时应省略 Separation 印版，避免品红刀线入 PNG；当前实现用 **内缩刀线 bbox** 裁切，与试裁 `preview.png` 一致。

#### UI 接线

- `lookupRoomTokenArt` → `room-token-print-art-map.json`（`pngRel`）。
- `ExplorationArtImage` 仅 `/print-card-art/…`；无本地缓存时占位「无本地卡图」，**不**再请求 `/tts-card-art/token-*`。
- 已删除 `exploration-art-map.json`；`cache-tts-card-art.mjs` 不再下载房间代币。

#### 测试

- Python：`python3 -m unittest discover -s tools/pipeline/print-card-art/tests`
- Web：`apps/web/src/card-art/resolve-exploration-art.test.ts`
