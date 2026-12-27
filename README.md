# ddbg-web

《暗黑地牢桌游》（Darkest Dungeon: The Board Game，简称 DDBG）网页客户端的私有仓库。核心盒（遗迹 Ruins 与最暗地牢）、Weald 与 Cove 已合入主干，采用单设备、1–4 人轮流操作（hot-seat）、英文卡面 + 中文 UI；全部 18 名英雄常驻开放，后续继续推进 Warrens 等地点扩展。

仓库保持私有，是因为卡图和版图的美术版权属于原游戏与桌游发行方。**本地印刷 PDF 是卡牌文字、数字与美术的唯一来源**：从 PDF 导出的 PNG 只留在 gitignored 的本地缓存，不进仓库；TTS 创意工坊资源已不再使用。规划见 [docs/plan.md](./docs/plan.md)（大纲 v0.2），给编码代理的约定见 [AGENTS.md](./AGENTS.md)，命名规范见 [docs/id-naming-rules.md](./docs/id-naming-rules.md)（必读），规则裁定见 [docs/rulings.md](./docs/rulings.md)。现行核心规则说明书 v0.3 在 [docs/spec/core-rules-spec-v0.3.md](./docs/spec/core-rules-spec-v0.3.md)。图标图例在 [docs/data-legend.md](./docs/data-legend.md)（词典 v1.8 已入库，见 R-048 / Q-47）。

## 开发

当前主干已集成核心盒、Weald 与 Cove；开发进度与历史记录见 [Weald 开发计划](./docs/plans/weald-development-plan.md)、[Cove 开发计划](./docs/plans/cove-development-plan.md) 及 [docs/README.md](./docs/README.md)。

Node.js `24.21.0`（`.nvmrc`）和 pnpm `12.9.1`（根目录 `packageManager`）。

```bash
pnpm install
pnpm dev              # 启动 apps/web（http://localhost:8080）
pnpm typecheck
pnpm lint             # ESLint、Prettier、结构与文档链接校验
pnpm format
pnpm test             # 全仓单元测试（engine / data / web / pipeline）
pnpm test:e2e         # Playwright E2E
pnpm test:e2e:preview # 生产预览冒烟
pnpm build
```

`pnpm dev` 默认打开正式建队与战役入口；`/?phase=3&play=1` 是同一正式入口。`/?phase=3` 打开地牢调试沙盒，`/?view=battle` 打开战斗调试沙盒，`/?view=tabletop` 保留桌面 mock 原型。

### 本地卡图缓存（可选）

正式战役界面的场景和装饰图标可从本地素材库加载。Windows 默认使用 `D:\DarkestDungeon_美术资产`，其他平台默认使用 `.cache/campaign-art/`，也可在启动前设置 `DDBG_CAMPAIGN_ART_ROOT` 指向保持原目录结构的素材库。开发服务和 `vite preview` 仅提供 [界面素材映射](./apps/web/campaign-art.ts) 中列出的 PNG。静态构建不打包这些图片。缺图时仍可使用文字和键盘操作，页面右上角可切换场景背景。

运行时卡图均为**印刷 PNG**（不入库）：英雄技能、怪物、探索房间牌 / QuestMap、房间代币、Monster Stance 整板、英雄立牌等映射见 `apps/web/src/card-art/*-print-art-map.json`，导出到 gitignored `.cache/print-card-art/`（见 [docs/print-card-art-local.md](./docs/print-card-art-local.md)）。无本地缓存或加载失败时 UI **占位**，不回退任何外部图源。

```bash
node tools/pipeline/scripts/export-print-card-art.mjs --input /path/to/EN_FILES --out .cache/print-card-art
# 可选：DDBG_PRINT_CARD_ART_CACHE
```

**美术唯一真实来源是本地印刷 PDF**，TTS 创意工坊不再作为美术资产的核对参照。需要生成或更新映射时，只用 `tools/pipeline/scripts/` 下的 `build-print-*.mjs`。**不要把印刷 PNG 提交进仓库。**
