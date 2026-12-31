# 正式战役交互审查与复现清单

> 同日已按原编号完成迭代，见[正式战役交互改动与复测](campaign-interaction-fixes-2026-12-30.md)。以下保留改动前的复现记录。

先补回掷骰前的撤离入口，再拦住一次双击引发的两笔团队支出。两处都能在现有规则内修复。战斗建议优先缩短键盘路径、说清最后一点行动的去向。保留现有美术、任务比较、攻击试算与分支恢复。

2026-12-30 · main 的 be409f52 加本轮开始时已有的工作区修改。独立生产预览，桌面正式入口。三人同屏、默认阵容、核心盒 Radiant 种子 15，分支从第 7 步回村。另用本轮整局回放生成的存档检查替补、失败和四包最终战。

本机图文版位于 `.cache/ux-01a2c69f/index.html`，按流程收录 71 张本轮截图。文中图号对应图文版。图片仅保存在本机，不随仓库提交。

## 九段流程

| 步骤                | 状态               | 实测内容                                                                                                                   |
| ------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1. 建队与三人同屏   | 可用，缺技能建议   | 默认阵容交给三人，第一人操作十字军和修女。重名提示和分配校验有效。                                                         |
| 2. 抽任务与开局补给 | 顺畅               | 改选 Fundraiser I 再返回建队，重新进入仍保留选择。改回 Scout Ahead I，抽 Collector I，依次选火把、药水、工具、火把、食物。 |
| 3. 探索与撤离       | 缺合法操作         | 起点 S 保存快捷档。选择 G 后先查行动栏，再结算探索骰。另用四包种子 27 的 S → E 交叉核对。                                  |
| 4. 奇物、守卫与部署 | 结果不够清楚       | 火把保护修女，开启 Display Cabinet，金币由 20 变 30。守卫骰为 3，转入 Healing Fountain。                                   |
| 5. 首战与第二行动   | 试算清楚，操作费力 | 首战用手动先攻和怪物自动回合。按 Tab 逐项走过棋盘，十字军攻击后再换姿态。                                                  |
| 6. 刷新、分支与回村 | 恢复可靠，确认较多 | 第 31 步刷新续玩，随后从首页读取第 7 步快捷档，直接从 S 提前撤离。原战斗草稿仍在。                                         |
| 7. 村庄与共享金币   | 有重复扣款风险     | 第 1 天访问升级区。另从第 12 步节点重试，在抽村庄事件前双击铁匠。                                                          |
| 8. 替补入队与失败   | 历史归属丢失       | 核心盒整局样本在第 1,031 步搜索酒馆，接替后再搜。另查第 1,309 步等待英雄耗尽的失败分支。                                   |
| 9. 最终战与战役回顾 | 能通关，轮次误导   | 四包第 2,867 步部署下一形态。另从 3,062 步确认最终战胜利，核对死门、最后一击和战役概览。                                   |

## 修复建议

P1 会影响合法决策、共享资源、键盘操作或历史信息。P2 影响判断或理解。P3 适合随相关界面改进。工作量「小」表示局部组件调整，「中」涉及多个组件、交互状态或回放。

### 1. 选完路线，掷骰前的撤离入口消失

P1 · 工作量小 · 步骤 3 · 图 08、09、10、55 · R-046，规格书 §3.1，R14–15

核心盒第 7 步能离开。第 8 步进入待选路线，Esc 不能取消。第 9 步选好 G，地图行动只剩掷骰。四包第 5 步同样如此。关键缺口在路线已定且尚未掷骰的窗口。

**建议**　正式地图只在 ready 挂载导航。awaitingHazards 未掷骰时应按 canLeaveDungeon 并列显示「离开地牢」，复用现有全员同意流程。待选路线时的 Esc 是另一项交互，不应擅自清除待选状态。

**复测**　两条路线共 56 次选路后，20 次引擎允许并实际返回离开确认，其中核心盒 12 次、四包 8 次。逐次检查页面入口与引擎一致。取消应保留目的地、骰数及随机游标，已掷骰和禁撤场景仍不可离开。

[formal-dungeon-exploration-view.tsx 第 180 行](../../apps/web/src/dungeon-sandbox/formal/formal-dungeon-exploration-view.tsx) · [dungeon-exit.ts 第 6 行](../../packages/engine/src/shared/dungeon/dungeon-exit.ts) · [dungeon-exit.test.ts 第 89 行](../../packages/engine/tests/shared/dungeon/dungeon-exit.test.ts)

### 2. 双击一次升级，团队可能多花 10 金

P1 · 工作量小 · 步骤 7 · 图 49、50、52、47 · 规格书 §4.1、§4.5，R33

在 1440×900 读取第 12 步，尚未抽村庄事件，滚到铁匠 I。报价 10 金、预计余额 18 金。两次独立重试都从 28 金变成 8 金，直接升至 III，第 14 步日志有两笔。1280×720 的第 1 天双击只消费一次，两个场景的阶段和布局都不同。

**建议**　升级前在原卡上展示「铁匠 I → II，支付 10 金，余 18 金」并明确确认。送出后收起报价，等级或余额变化使旧确认失效。共用组件覆盖升级区、建筑详情和驿站。现有同屏拦截只处理操作者变化。

**复测**　双击、按住 Enter 各至多提交一次。再次独立确认仍能升 III。取消不扣款、不换人。验证两种视口和两个时点。

[quest-summary-panel.tsx 第 370 行](../../apps/web/src/dungeon-sandbox/quest-return/quest-summary-panel.tsx) · [formal-frame.tsx 第 160 行](../../apps/web/src/tabletop/formal-frame.tsx) · [building-services.tsx 第 404 行](../../apps/web/src/dungeon-sandbox/hamlet/building-services.tsx) · [party-readiness.tsx 第 126 行](../../apps/web/src/dungeon-sandbox/hamlet/party-readiness.tsx)

### 3. 主操作藏在数十个焦点之后

P1 · 工作量中 · 步骤 5 · 图 20、20b、26、26c

进入首战，焦点回到页面，第一次 Tab 到保存进度，再按 41 次才到开始战斗。用棋盘 F 选 Bone Rabble 后，顺序 Tab 到使用技能还需 34 次，含 7 个标为禁用的角色行。数字键可选技能，另有目标下拉框。计数仅指这两段正向 Tab 路径。

**建议**　进战聚焦行动区标题，提供「跳到当前行动」。棋盘和站位列表各保留一个 Tab 入口，内部方向键移动。保留详情、禁用原因和同区多选，选目标不自动施放。

**复测**　建议目标为入战后 2 次以内 Tab 到开始，选完目标后 3 次以内可达确认。用键盘验证多选、取消、查看卡面及焦点返回。

[tactical-board.tsx 第 164 行](../../apps/web/src/battle/tactical-board.tsx) · [tactical-board.tsx 第 337 行](../../apps/web/src/battle/tactical-board.tsx) · [battle-view.tsx 第 732 行](../../apps/web/src/battle/battle-view.tsx) · [battle-view.tsx 第 1118 行](../../apps/web/src/battle/battle-view.tsx)

### 4. 替补入队会改写旧记录显示的人名

P1 · 工作量中 · 步骤 8 · 图 53、54

核心盒第 965 步恶女在酒馆消费 3 金。第 1,031 步搜索「酒馆」还能看到恶女，点击让替补入队后同一条变成「英雄」。修女的记录保持不变。变化发生在展示层，未观察到金币或原命令被篡改。

**建议**　非战斗文本从当前阵容查名字。复用战斗日志的思路，事件生成与回放时按当时公开信息保留参与者名称。不要靠当前席位猜历史姓名。

**复测**　按事件首次出现的显示值对照其留在最近 200 条时的后续显示，两条样本分别有 22 和 1 条文本变化。覆盖入队前后、刷新、旧档回放，检查中文名和搜索结果一致。

[player-event.ts 第 35 行](../../apps/web/src/dungeon-sandbox/player-event.ts) · [hero-name.ts 第 24 行](../../apps/web/src/shared/hero-name.ts) · [tabletop-formal-shell.tsx 第 358 行](../../apps/web/src/tabletop/tabletop-formal-shell.tsx) · [battle-log.ts 第 61 行](../../packages/engine/src/shared/battle/battle-log.ts)

### 5. 形态交接显示「第 7 / 4 轮」

P2 · 工作量小 · 步骤 9 · 图 58、59、60 · 规格书 §14.2，R30

四包第 2,867 步，先祖已败，等待部署。左下出现四轮轨和第 7 / 4 轮。下一形态能正常部署，回到第 1 轮，无四轮轨。未观察到强制撤退。

**建议**　当前组件用第 4 轮会否撤退来决定呈现。最终战特判仅覆盖 fighting。交接页应显示「形态 1/3 已击败 · 待部署」，让主按钮在行动区突出。保留普通遭遇的轮数限制。

**复测**　覆盖第 2,867、2,933 步两次等待部署及刷新，另核对普通战、首领任务里的普通房间和真正的首领战。

[tabletop-formal-shell.tsx 第 428 行](../../apps/web/src/tabletop/tabletop-formal-shell.tsx) · [formal-battle-initiative.tsx 第 53 行](../../apps/web/src/tabletop/sections/formal-battle-initiative.tsx) · [encounter-rules.ts 第 68 行](../../packages/engine/src/core/bosses/encounter-rules.ts)

### 6. 中文日志搜不到界面里的物品和建筑

P2 · 工作量中 · 步骤 4 · 图 17b、17c、51、52

第 20 步仅有 31 条记录，消耗过火把和食物，搜「火把」「饥饿」均为 0 条，「守卫」为 1 条。双扣后搜「铁匠」也为 0 条。正文出现 Hunger、blacksmith 和补给实例 ID。

**建议**　将事件中的物品、建筑、危险、角色、技能映射为玩家读到的名字。补给弃置需要记录当时的骰面。英文别名、详情也参与搜索，实例 ID 放在展开详情。

**复测**　相同步骤搜火把、饥饿、铁匠均能找到正确事件，铁匠有两笔。保留英文卡名检索，覆盖有多颗同类骰和消耗后读档。

[formal-frame.tsx 第 27 行](../../apps/web/src/tabletop/formal-frame.tsx) · [player-event.ts 第 35 行](../../apps/web/src/dungeon-sandbox/player-event.ts) · [hero-name.ts 第 38 行](../../apps/web/src/shared/hero-name.ts)

### 7. “搜索战役日志”的实际范围只有最近 200 条

P2 · 工作量小 · 步骤 4 · 图 17b、17c、63

核心盒第 130 步、四包第 136 步已达到 200 条上限。两条路线累计分别产生 3,719 和 4,608 条事件，终局内存日志各保留 200 条。这里统计的是消息条数，非存档命令数。

**建议**　先显示「搜索最近 200 条」和覆盖范围，空结果区分无匹配和更早记录未载入。跨任务回顾链接到已有概览。若需要更早明细，可按需回放分段。

**复测**　在第 199、200、201 条及长档重载后核对范围提示与搜索结果。避免每次按键回放整局。

[campaign-action.ts 第 54 行](../../apps/web/src/dungeon-sandbox/campaign-action.ts) · [quest-save.ts 第 127 行](../../packages/engine/src/shared/quest/quest-save.ts) · [formal-frame.tsx 第 62 行](../../apps/web/src/tabletop/formal-frame.tsx)

### 8. 技能用完，界面没有把玩家带到下一项合法行动

P2 · 工作量中 · 步骤 5 · 图 27、28、29、30 · R-132，规格书 §6.4，R18–19

首击后十字军还剩 1 行动，界面自动选中暂无目标的 Smite。另一张也无目标，刚用的技能已禁用。上方仍提示点亮框。玩家得自己发现移动菜单里的原地移动。

**建议**　在所有手牌均无合法目标时，显示当前可行的行动，例如「移动到 F」「原地移动并结束回合」「与恶女换姿态」。只列合法操作，仍由玩家选择，保留先用补给等机会。

**复测**　第 30 步能直接理解剩余行动的用途。必须移动的场合不显示原地移动，不引入免费跳过。

[battle-view.tsx 第 854 行](../../apps/web/src/battle/battle-view.tsx) · [battle-intent.ts 第 326 行](../../apps/web/src/battle/battle-intent.ts)

### 9. 换姿态的按钮没有说明会与谁交换，也没提示回合结束

P2 · 工作量小 · 步骤 5 · 图 31、32 · 规格书 §6.4，R19

第 30 步点击「向后换姿态」就进入第 31 步。恶女换到进攻，十字军转防御，区域仍各为 J 和 I。玩家归属正确，回合直接结束，主提示仅写「回合结束」。

**建议**　在空白区并列展示双方姿态、区域不变、成本和换位后可用技能。最后一点行动时直接写「与恶女交换 · 结束回合」。沿用试算反馈条给换位结果。

**复测**　检查首位、末位、已行动的交换对象和仅剩 1 行动。预览不写命令。

[battle-view.tsx 第 939 行](../../apps/web/src/battle/battle-view.tsx) · [tactical-board.tsx 第 275 行](../../apps/web/src/battle/tactical-board.tsx)

### 10. 瞄准时提示可选空区，实际空区全部禁用

P2 · 工作量小 · 步骤 5 · 图 24、25、26 · R-025，规格书 §6.4，R19

第 29 步 Zealous Accusation 只有 F 区的敌人合法，B、D、G、H 都不可选。下方仍写可选择合法空区。点中唯一目标后，下拉框仍说「选择角色」，旁边显示 1/2。

**建议**　用 targeting.areas 的实际结果控制提示和空区选择器。有目标后写「已选 Bone Rabble，可施放，本区无其他目标」。有合法空区时才说明空放成本。

**复测**　覆盖仅角色、仅空区、多选未满和无目标四种状态。人数上限和确认按钮互相吻合。

[battle-view.tsx 第 1040 行](../../apps/web/src/battle/battle-view.tsx) · [battle-view.tsx 第 1098 行](../../apps/web/src/battle/battle-view.tsx)

### 11. 探索结算跳过了玩家最关心的一行结果

P2 · 工作量小 · 步骤 4 · 图 15、16、17、17b、23

第 18 步使用了火把保护，三行被抵消的负面效果绿色最突出，实际生效的 10 金反而普通。结算后金币从 20 跳到 30，下一步守卫骰掷出 3。默认右栏只剩折叠记录，得另开日志才看到点数。

**建议**　右栏保留与战斗一致的上一步结果，例如「修女 · 火把抵消 3 项 · 金币 20 → 30」「G 守卫骰 3 · 遭遇守卫」。已抵消项标出文字并降低视觉权重，下一步紧邻结果。

**复测**　无需打开日志即可回答谁、用了什么、得到了什么、为何开战。只展示已经公开的结果。

[formal-tabletop-scouting-panel.tsx 第 141 行](../../apps/web/src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel.tsx) · [formal-tabletop-scouting-panel.tsx 第 410 行](../../apps/web/src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel.tsx) · [tactical-board.tsx 第 275 行](../../apps/web/src/battle/tactical-board.tsx)

### 12. 新手知道队里缺治疗，却看不到该怎么换

P2 · 工作量中 · 步骤 1 · 图 01、02、03b

默认 9/12 项符合起手姿态，治疗 0 项。战术建议换位后 10/12，治疗仍为 0。每人默认选择目录前三项，3/3 时其他技能灰暗。这里的治疗仅指已选、起手姿态可用技能。

**建议**　保留默认配置。让「治疗 0 项」可点，列出可换入的本队治疗技能及会失去的技能。先预览再替换。技能满时提示可先取消一项，已锁定英雄保持不动。

**复测**　新玩家从治疗缺口一步找到可用候选，不读英文原卡也能看出替换影响。允许保留原队直接出发。

[formal-party.ts 第 44 行](../../apps/web/src/dungeon-sandbox/quest-setup/formal-party.ts) · [party-tactics.tsx 第 21 行](../../apps/web/src/dungeon-sandbox/quest-setup/party-tactics.tsx)

### 13. 无额外决定时，回村前三屏几乎重复

P3 · 工作量中 · 步骤 6 · 图 36、37、38、39、40 · 规格书 §3.2，R29、R32

第 9 至 12 步先核对收益、开始回村，再兑换补给。无意志转换和替补选择时，前两屏反复展示同一阵容、金币和零经验。兑换前显示 20 → 28 金很有用。

**建议**　保留一次收益复核，在无需玩家决定时按原顺序推进至兑换预览。遇到捐献、替补、意志或任何其他待选立即停。保留先使用补给。

**复测**　对比命令序列、读档和最终状态。无分支路线少一次确认，有选择的路线不越过任何决定。

[quest-summary-panel.tsx 第 269 行](../../apps/web/src/dungeon-sandbox/quest-return/quest-summary-panel.tsx) · [campaign-action.ts 第 31 行](../../apps/web/src/dungeon-sandbox/campaign-action.ts)

### 14. 终局藏起了最值得记住的一刻

P3 · 工作量小 · 步骤 9 · 图 56、57、60、61、62、63

失败页把压力达到 10 和心脏病藏在折叠记录内，展开又出现「等待驿站替换接口」「不推定战役失败」。胜利页保留了十字军死门，却把麻风剑客 Chop 的致胜一击折叠起来，概览最近三条也刚好漏掉它。

**建议**　在终局标题下放一行因果。失败可写「强盗心脏病阵亡，驿站已无替补」。胜利可写「麻风剑客使用 Chop，造成 18 伤害，击败 Heart of Darkness」。留出回顾四幕与导出的入口。

**复测**　从终局档打开与实时结束显示相同因果。优先展示玩家事件，过滤内部流程文字。无可验证击杀归属时只写已知事实。

[campaign-result.tsx 第 97 行](../../apps/web/src/dungeon-sandbox/quest-return/campaign-result.tsx) · [campaign-overview.tsx 第 194 行](../../apps/web/src/dungeon-sandbox/campaign-overview.tsx)

### 15. 棋盘、角色列表与行动栏重复占用视线

P3 · 工作量中 · 步骤 5 · 图 20、26b、26c、31

1024×640 和 1280×720 下测得棋子按钮高 20 CSS 像素、区域按钮高 22。紧凑视口出现局部滚动。同一英雄在左栏、棋盘、站位表和目标下拉中重复。试算和使用技能仍可见。

**建议**　把试算、目标名和确认放在相邻区域。保留较大的站位行作替代点击入口，次要信息按需展开。扩充棋子可点范围时验证同区相邻目标不重叠。英文装饰字留给标题，反复扫读的技能名沿用正文体。

**复测**　在两个紧凑视口检查同区叠放、长名字、试算展开和键盘焦点。尺寸是风险提示，不据此声称违反无障碍标准。

[tactical-board.tsx 第 200 行](../../apps/web/src/battle/tactical-board.tsx) · [battle-view.tsx 第 1040 行](../../apps/web/src/battle/battle-view.tsx)

## 回放和验证

两条路线以手动模式调用战役命令。核心盒 Radiant 15 共 2,468 步，四包 Stygian 27 共 3,063 步，均胜利。两局分别有 360、465 次回合开始决定，31、29 次换姿态。930、1,154 个待选状态中，分别有 506、658 个仅一个选项。部分窗口还可以使用补给或饰品，不能把这些统计直接换算为可删除的点击数。保留 R-027、R-028 的时机。

- 浏览器视口覆盖 1366×768、1280×720、1024×640 和 1440×900，各尺寸按对应问题抽查。测试用站点与常用开发端口隔离。
- Node 24.21.0、pnpm 12.9.1。Web 生产构建、全仓类型检查与 lint 通过。定向 Vitest 8 个文件 53 项通过，包括[两条整局路线](../../apps/web/tests/dungeon-sandbox/campaign/campaign.test.ts)、日志、战斗呈现、快速回合、自动存档、决策预览、村庄事件和[撤离](../../packages/engine/tests/shared/dungeon/dungeon-exit.test.ts)。另用临时测试逐步统计两条手动路线，对合法撤离窗口只在副本上试发命令。未跑全仓 Vitest 或全套 Playwright。
- [核心规则规格书](../spec/core-rules-spec-v0.3.md)与[项目裁定](../rulings.md)为核对依据。无新增规则待确认项。

浏览器手走开局至第一次攻击、换姿态和回村消费，后期按节点导入。整局使用仓库测试路线和不同于默认队的预设阵容，未逐步手玩两局。没有真人计时、读屏器或全面无障碍合规评测。优先级和工作量是审查建议。未修改运行时代码、卡牌数据或存档格式。

## 为什么现有测试通过，页面仍会漏操作

1. [引擎测试](../../packages/engine/tests/shared/dungeon/dungeon-exit.test.ts)已验证选路后撤离和取消，但[正式探索冒烟](../../apps/web/e2e/core/formal-exploration.spec.ts)选路后只检查掷骰按钮。可在同一条路径中补上「离开 → 取消 → 仍在原处且可掷骰」，并用回放中的状态检查合法行动能否在正式界面触发。
2. [先攻栏测试](../../apps/web/src/tabletop/sections/formal-battle-initiative.test.ts)直接传入遭遇状态，采用默认四轮上限。第 7 / 4 轮的问题来自父级传参，适合将[最终战存档冒烟](../../apps/web/e2e/core/final-battle-save.spec.ts)扩展到等待部署下一形态时再检查，避免仅验证孤立组件。
3. [玩家日志测试](../../apps/web/tests/dungeon-sandbox/player-event.test.ts)已覆盖战斗目标离场后的名称。用同样的前后状态对照覆盖非战斗事件，特别是已消费的补给和被替换的英雄。回放前后都得到「英雄」也可能通过一致性断言，需要与事件发生当时的文字比较。

## 建议顺序

先做撤离和建筑升级，各补一条正式入口冒烟。再做战斗键盘导航、换姿态和无目标引导。日志归属用事件与回放测试覆盖，最终战冒烟延伸到形态交接。最后再安排默认技能建议和回村节奏。
