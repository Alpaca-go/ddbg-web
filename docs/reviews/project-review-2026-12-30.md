# 四包战役复查与优化建议

后续已按下列顺序处理六项建议，验证结果见[四包战役六项优化与实测](campaign-optimizations-2026-12-30.md)。本页保留改动前的复现过程与数据。

2026-12-30，`main` 的 `be409f52`。本轮只记录发现和建议，未修改玩法、存档格式、内容数据或运行时代码。复查基于[桌面交互改动](desktop-ux-fixes-2026-12-30.md)之后的生产构建。

**优先处理长档恢复和跨页存档提示。** 前者能让最近操作无法恢复，后者会让玩家读入另一局。出征地点和清房数可以单独修正，现有命令和奖励结算都可以保留。

## 1. 长档在快速刷新后会积累未压缩草稿

在独立 Chromium 环境中，从空站点存储开始，每轮导入四包 Stygian 种子 27 第 3,000 步的同一份 v2 存档。未预填存储，也未模拟写入失败。

| 操作                                                 | 结果                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| 对照组，抽取先攻后停留到草稿压缩完成                 | 第 3,001 步的草稿为 36,379 个字符。                          |
| 连续 8 次重新导入、抽取先攻并立即刷新                | 各留下 642,685 个字符，8 份合计 5,141,480 个字符，均未压缩。 |
| 第 9 次再结算回合开始，概览显示第 3,002 步，立即刷新 | 仍只有 8 份草稿，“继续上次”只到第 3,001 步。                 |
| 第 10 次同样推进，停留超过 1.8 秒                    | 页面提示“恢复草稿写入失败，请导出存档文件”。                 |

这是快速重复读档的压力场景。字符数按存储值的字符串长度统计，实际可存份数取决于存档内容、站点已有数据和浏览器。原始导入文件和已有草稿均保留。

[自动保存](../../apps/web/src/dungeon-sandbox/save/automatic-save.ts)先同步写入整份 JSON，只有页面仍可见时才尝试压缩。退出时留下的较大草稿，在下次[新建会话](../../apps/web/src/dungeon-sandbox/save/automatic-storage.ts)后没有补压缩机会。即使压缩版放得下，原文写入失败也会直接结束。

**改法与验收** 保留退出前同步写入。首页或读档后空闲时逐份补压缩大草稿，复用 `compactDraft` 的原值比对，保留时间及分支。页面可见时若原文超额，尝试压缩后再写，写入前复核会话、步数与原值。复测第 3,002 步可恢复，另测压缩期间有新进度、手动删除或其他页面写入。不要按种子和步数删档，同一步可能有不同的选择。

## 2. 快捷档被替换、当前草稿被删除后，顶栏仍显示旧状态

- **跨页快捷档。** A 页保存种子 15 第 0 步，B 页保存种子 16 第 1 步。回到 A 仍显示“已保存到本机快捷档 · 第 0 步”。读取时只有通用替换确认，确认后实际读入 B 的第 1 步。现有[写入保护](../../apps/web/src/dungeon-sandbox/save/quest-save-storage.ts)能检查保存期间发生的更改。[其他页面提示](../../apps/web/src/dungeon-sandbox/save/other-campaign-tab.ts)只匹配相同种子、模式和首趟任务，所有战役却共用一个快捷档键。
- **局内删除。** 种子 15 抽取迫近威胁后，等第 1 步草稿写入。在“存档位 → 自动备份”中确认移除它。此时只剩第 0 步节点，顶栏仍写“恢复草稿 · 第 1 步”。未执行任何新命令就刷新，第 1 步草稿再次出现。[删除操作](../../apps/web/src/dungeon-sandbox/save/quest-slots.tsx)刷新了列表，[草稿写入逻辑](../../apps/web/src/dungeon-sandbox/save/automatic-save.ts)仍会在退出时补写缺失的键。

**改法与验收** 记录快捷档成功读写时对应的版本，跨页变更后提示“快捷档已由其他页面更新”，并在读取确认中展示种子、任务和步数。保留同种子多页面提示的现有范围。给当前会话草稿加“本页使用中”标识，明确说明会再次备份，或让确认移除对当前步持续生效。验收时同时检查顶栏、存档列表和刷新后的实际读回结果。

## 3. 三幕首领出征都预览成了遗迹

从四包种子 27 的 3,063 步完整命令中重放到三处待选节点，分别生成并校验 v2 前缀。生产页面逐一导入，查看选卡和“查看原卡”，确认出征后再保存，核对实际地点与首领。

| 待选步数 | 选卡与原卡详情 | 确认后步数 | 实际出征                 |
| -------- | -------------- | ---------- | ------------------------ |
| 319      | 遗迹           | 320        | 荒野 · Brigand Pounder I |
| 908      | 遗迹           | 909        | 海湾 · Siren II          |
| 1,518    | 遗迹           | 1,519      | 海湾 · Drowned Crew III  |

[候选任务](../../apps/web/src/dungeon-sandbox/expedition/scouting-shared-blocks.tsx)直接传入[通用首领卡](../../packages/data/src/core/quests/p019-face-the-threat.ts)的静态地点。[卡片与详情](../../apps/web/src/dungeon-sandbox/quest-setup/quest-card-field.tsx)都显示这个值。[出征引擎](../../packages/engine/src/shared/hamlet/hamlet-location-embark.ts)还会读取当前威胁和地点能力。

**改法与验收** 将地点解析提取为只读函数，供候选、详情和实际出征共用。预览不建牌堆、不消耗随机数。沿用上表三处节点，补遗迹和兽窟对照，核对点击前后地点一致，确认只新增一条命令。

## 4. 区分实际清房数、任务目标和奖励

四包种子 27 经过 10 次回村。其中两次[战役概览](../../apps/web/src/dungeon-sandbox/campaign-overview.tsx)少报了已清理的房间，经验与引擎摘要一致。

| 回村步数 | 任务              | 地图已清理                | 概览 | 每人 XP |
| -------- | ----------------- | ------------------------- | ---- | ------- |
| 120      | Circle of Witches | E 奇物房，共 1 间         | 0 间 | 0       |
| 302      | Deep Horrors      | A 空房、B 目标房，共 2 间 | 1 间 | 1       |

[任务结算](../../packages/engine/src/shared/dungeon/dungeon-quest.ts)对部分任务只把符合目标类型的房间写入摘要。[战役记录](../../packages/engine/src/shared/quest/campaign-journal.ts)把这个数组长度当成总清房数，[回村页面](../../apps/web/src/dungeon-sandbox/quest-return/quest-summary-panel.tsx)的队伍栏则统计所有已清理房间。建议在回村记录生成时从 `d.rooms` 取总数，任务计数和经验继续取摘要。给[现有整局回归](../../apps/web/tests/dungeon-sandbox/campaign/campaign.test.ts)增加独立的房间数断言。仅比较手动、快速和回放三份日志是否相等，会漏掉三者共有的显示偏差。

海湾还有一处类似问题。[任务卡速览](../../apps/web/src/dungeon-sandbox/quest-setup/quest-card-field.tsx)给 The Shipwrecks 和 Tainted Trinkets 都返回“每清理 1 个目标得 1 XP，最多 3 XP”。[实际结算](../../packages/engine/src/shared/dungeon/dungeon-quest.ts)分别按找到的神像和净化的饰品计数。建议将这两种计数单位带入选卡，与[探索进度](../../apps/web/src/shared/quest-objective-line.ts)及回村摘要对照，覆盖清房但未拿到目标物的情况。

**后续复用风险。** 扫描 64 条任务定义，只有 [Test the Waters](../../packages/data/src/cove/quests/p001-test-the-waters.ts) 在[通用经验上限函数](../../packages/data/src/shared/quests/basic-quests.ts)中得到小数。它将 3 间目标房除以每点经验需要的 2 份水样，返回 1.5。以 6 份水样调用探索进度和[海湾结算函数](../../packages/engine/src/cove/quests/quest-xp.ts)，两者均为 3 XP。当前两处已有独立处理，没有发现少发经验。建议让通用函数区分房间上限和样本上限，并用 0、1、2、5、6 份水样验证。

## 5. 新战役的默认随机种子

这是产品选择。两次从无参数的首页按默认配置开局，均使用种子 1，候选均为 Rising Threat I 和 Fundraiser I。选定同一任务、抽取迫近威胁并掷开局补给骰后，两局的规则态摘要完全一致。

[出征准备](../../apps/web/src/dungeon-sandbox/quest-setup/quest-expedition.tsx)已有随机种子按钮，位于折叠的高级选项中。若希望普通玩家每次获得不同开局，可以只在新建战役时生成一次种子，返回建队、恢复草稿、显式 `?seed=` 和读档都沿用已知值。依赖固定路线的测试显式传种子。相同种子和命令仍应产生相同结果。

## 6. 缩短本地定向测试的等待

使用[仓库 Vitest 配置](../../vitest.config.ts)，选择自动存储、快捷档、决策预览、任务进度、撤离和海湾基础任务 6 个文件共 41 项。保持双进程和测试隔离。先用独立空目录建立缓存，再交替关闭和开启 `--fsModuleCache` 各 3 次。每次都启动新进程，全部通过。

| 模式         | 从启动 pnpm 到进程结束 | 中位数   |
| ------------ | ---------------------- | -------- |
| 首次建立缓存 | 10.37 秒               | 单次     |
| 默认         | 9.90、10.99、10.55 秒  | 10.55 秒 |
| 复用缓存     | 4.74、4.77、5.34 秒    | 4.77 秒  |

本机重复运行节省约 55%。可先在频繁重跑的定向测试中使用下面的命令。首次运行和全仓 CI 的收益需要分别测量。

```sh
pnpm exec vitest run --fsModuleCache apps/web/tests/dungeon-sandbox/automatic-storage.test.ts apps/web/src/dungeon-sandbox/save/quest-save-storage.test.ts apps/web/tests/dungeon-sandbox/decision-previews.test.tsx apps/web/src/shared/quest-objective-line.test.ts packages/engine/tests/shared/dungeon/dungeon-exit.test.ts packages/engine/tests/cove/quests/basic-quests.test.ts
```

## 验证范围

- Windows，Node.js 24.21.0，pnpm 12.9.1，Playwright 使用独立的 Chromium 151 浏览器环境，视口 1280 × 800。生产构建写入本机忽略目录。建队 6 个脚本，gzip 后 114,524 B，出征累计 16 个脚本，gzip 后 792,393 B。全部 23 个脚本无静态循环，运行时数据构建器为 0。
- 仓库定向 Vitest 13 个文件、72 项全部通过，包括核心盒与四包整局、失败分支、手动与快速战斗一致性、回放、存储、出征、撤离和四包任务卡构建。另用本机脚本校验了种子 27 的终局摘要、三份首领出征前缀和任务经验上限。没有向仓库添加存档或私有素材。
- 本轮浏览器核对集中在上述场景，未重跑全仓 Vitest、完整 Playwright 套件或真实部署网络。没有新增玩法裁定。
