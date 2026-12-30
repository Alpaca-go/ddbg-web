# ddbg-web

《暗黑地牢桌游》（Darkest Dungeon: The Board Game，简称 DDBG）网页客户端的私有仓库。核心盒（遗迹 Ruins 与最暗地牢）、Weald、Cove 和 Warrens 已合入主干。支持单设备 1–4 人轮流操作（hot-seat），使用英文卡面和中文界面。全部 18 名英雄常驻开放。

仓库保持私有，是因为卡图和版图的美术版权属于原游戏与桌游发行方。**本地印刷 PDF 是卡牌文字、数字与卡面美术的唯一来源**：从 PDF 导出的 PNG 只留在 gitignored 的本地缓存，不进仓库；TTS 创意工坊资源已不再使用。规划见 [docs/plan.md](./docs/plan.md)（大纲 v0.2），给编码代理的约定见 [AGENTS.md](./AGENTS.md)，命名规范见 [docs/id-naming-rules.md](./docs/id-naming-rules.md)（必读），规则裁定见 [docs/rulings.md](./docs/rulings.md)。现行核心规则说明书 v0.3 在 [docs/spec/core-rules-spec-v0.3.md](./docs/spec/core-rules-spec-v0.3.md)。图标图例在 [docs/data-legend.md](./docs/data-legend.md)（词典 v1.8 已入库，见 R-048 / Q-47）。

## 开发

核心盒、荒野、海湾、兽窟和四包混合战役在三种难度下均已有最终胜利回放。路线、已知边界和实测结果见[七阶段优化与整局验证](./docs/reviews/campaign-polish-2026-12-29.md)。跨页存档、快速战斗和同屏交接见[四包战役游玩优化](./docs/reviews/campaign-playability-2026-12-30.md)。开发进度与历史记录见 [Weald 开发计划](./docs/plans/weald-development-plan.md)、[Cove 开发计划](./docs/plans/cove-development-plan.md)、[Warrens 开发计划](./docs/plans/warrens-development-plan.md) 及 [docs/README.md](./docs/README.md)。

Node.js `24.21.0`（`.nvmrc`）和 pnpm `12.9.1`（根目录 `packageManager`）。

```bash
pnpm install
pnpm art:prepare      # 可选，在本机为已有私有资源生成缩略图
pnpm dev              # 启动 apps/web（http://localhost:8080）
pnpm typecheck
pnpm lint             # ESLint、Prettier、结构与文档链接校验
pnpm format
pnpm test             # 全仓单元测试（engine / data / web / pipeline）
pnpm test:e2e         # Playwright E2E
pnpm test:e2e:preview # 生产预览冒烟
pnpm build
```

单独执行 `pnpm exec vitest run apps/web/tests/dungeon-sandbox/campaign` 可以复验核心盒和四包整局。两条路线从正式战役入口建队，覆盖替补、失败分支、形态交接和最终胜利。无需私有图片或已有存档。

`pnpm dev` 默认打开正式建队与战役入口；`/?phase=3&play=1` 是同一正式入口。`/?phase=3` 打开地牢调试沙盒，`/?view=battle` 打开战斗调试沙盒，`/?view=tabletop` 保留桌面 mock 原型。

### 规则速查与新手指引

在正式战役顶部打开“规则速查”，可以按中文、英文或效果搜索图标。点“新手指引”会从当前阶段开始，支持切换到其他阶段、查看核心规则书页码或查相关图标。查阅不会提交行动。按 Esc 关闭速查，原先的技能和目标选择保留。

### 快速战斗和同屏分配

在先攻栏或顶栏“战役设置”勾选“快速战斗”，可以连续处理当前角色无需决定的步骤。遇到可用补给、饰品、怪物落点、挤出、英雄行动或下次抽先攻时暂停。该选项默认关闭，仅当前页面有效，每一步仍会记入存档。

建队时或在“战役设置”里选择“同屏玩家”，可以给 1–4 名玩家填写昵称并分配四个席位。多人时顶栏提示该由谁操作，公共决定由全队商量。换位不改变归属，替补继承原席位。当前标签页刷新后保留分配，导出战役不包含昵称。

### 保存与恢复

快捷档和三个可命名的独立存档位保存在当前浏览器、当前站点。进度提示标明上次保存或读取的来源和步数。切换设备、清理浏览器或更换端口前，展开“存档文件”导出 JSON，稍后可在开局页面导入。近期日志从已接受的命令中恢复最近 200 条事件。终局可单独导出 JSON 回看，不会覆盖已有快捷档和存档位。在支持压缩的浏览器中，还可以直接读写 `.json.gz`。解压后是相同的 JSON。长档回放时可查看已处理的命令数，核验快照通过后才会替换当前局。

正式战役会在进入地牢、战斗前后、任务结算、回村、村庄日末、换幕和最终形态等节点写入独立的滚动备份，保留最近三份。暂停操作、连续操作一段时间或切到后台时，还会尝试写入一份恢复草稿。意外退出后，在首页选“恢复进度”，或在局内打开“存档位 → 自动备份”。活跃页面会独立保留自己的节点副本。其他页面轮换掉共享备份后，可在自动备份中刷新列表、勾选“只看草稿”找回进度。界面也会估算存档用量。读取时会完整回放，草稿损坏可改用较早的节点。断电可能丢失最后几步，浏览器额度不足或清理站点数据也会影响本机保存。

战斗已有行动时，可以在“存档文件”选择“另存本战开局”，导入副本后从本场第一次抽先攻前继续。最终战按当前形态区分。旧进度若已抽任务才发现铁匠临时强化缺少原技能，可选择“另存抽牌前进度”，导入副本后先装回技能。两种副本都从原命令日志严格重建，下载副本不改变当前局，也不覆盖本机存档位。

出征准备加载失败时可选“保留编队并重新加载”。若地牢或战斗版图无法显示，先保存或导出当前进度，网络恢复后再重新加载和读档。浏览器发起下载后请确认文件已落盘。

### 本地卡图缓存（可选）

正式战役界面的场景和装饰图标可从本地素材库加载。Windows 默认使用 `D:\DarkestDungeon_美术资产`，其他平台默认使用 `.cache/campaign-art/`，也可在启动前设置 `DDBG_CAMPAIGN_ART_ROOT` 指向保持原目录结构的素材库。开发服务和 `vite preview` 使用[界面素材映射](./apps/web/campaign-art.ts)提供场景、建筑、人物和技能图标。静态构建不打包这些图片。已配置图片的独立静态站点还需提供同源的 `/ddbg-art.json`，详见[私有图片服务](./docs/repo-layout.md#私有图片服务)。缺图时仍可使用文字和键盘操作，页面右上角可切换场景背景。

卡图原件均为**印刷 PNG**（不入库）。英雄技能、怪物、探索房间牌 / QuestMap、房间代币、Monster Stance 整板、英雄立牌等映射见 `apps/web/src/card-art/*-print-art-map.json`，导出到 gitignored `.cache/print-card-art/`（见 [docs/print-card-art-local.md](./docs/print-card-art-local.md)）。无本地缓存或加载失败时 UI **占位**，不回退任何外部图源。

```bash
node tools/pipeline/scripts/export-print-card-art.mjs --input /path/to/EN_FILES --out .cache/print-card-art
# 可选：DDBG_PRINT_CARD_ART_CACHE
```

本机安装 Playwright Chromium 后，可运行 `pnpm art:prepare` 为现有资源生成 WebP 缩略图。再次执行只生成缺失或源文件已变更的版本。缓存位于 `.cache/web-art/`，缺少缩略图时读取原图。

**卡面只从本地印刷 PDF 核对**，TTS 创意工坊不再作为美术资产的核对参照。需要生成或更新映射时，只用 `tools/pipeline/scripts/` 下的 `build-print-*.mjs`。**不要把印刷 PNG 提交进仓库。**
