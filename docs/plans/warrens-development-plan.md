# Warrens 开发计划

## 2026-12-29 最终战胜利与出征保护

- [本轮整局验收](../reviews/campaign-polish-2026-12-29.md)覆盖核心与兽窟三种难度及四包混合三种难度，均用正式内容和合法命令战胜 Heart of Darkness。兽窟独立路线种子分别为 21、13、18。
- 另保留 Radiant 种子 13 的第 1,968 步无替补失败。回到第 1,912 步重新安排准备后，第 3,043 步最终胜利。该历史前缀曾使用 3 瓶任务药水，独立于上面的验收路线。2026-12-30 按 R-308 保留原日志结果，新命令禁止普通消耗。出征前提示零生命和无替补，临时铁匠升级缺少原卡时可在抽任务前手动修复。
- 实测第 1,940 步已抽任务、缺少 Pistol Shot 的历史分支。通过“存档文件 → 另存抽牌前进度”导出第 1,939 步副本，导入后装回技能，仍抽到 Light the Way。原档保持不变。最终战另存开局按各形态的部署命令区分。

## 2026-12-29 三幕整局和最暗地牢续接复验

- [整局测试](../../apps/web/tests/dungeon-sandbox/warrens-campaign.test.ts)采用正式网页目录、命令选项和三幕两步部署。种子 13，Radiant，核心盒与兽窟。从首趟抽选连续击败 Brigand Vvulf I、The Flesh II、Swine Prince III，逐幕重载，第 1,935 步进入 Belly of the Beast。保留驿站无人可替补时的自然失败分支，第 1,968 步终局可回放。
- 发布面板改为共用首领房入口名称和脚本常量。完整网页目录补入已核准的四张 III 级普通怪战斗面。连续遗迹任务 Disruption 旁置 04、08，Bigger Troubles 遇 Carrion Infestation 时确保每个实例只在一个位置。旧档按命令重建历史牌序后比对，篡改拒绝。详见[复验记录](../reviews/campaign-upgrade-2026-12-29.md)。
- 生产预览逐幕核对 365、941、1,712 步的部署入口，重存和原命令路线一致。两份食腐虫旧档进入战斗前均恢复为 55 个不同实例。三幕地点战役、回村和最暗入口已验证。另一个治疗分支进入 Light the Way，已在浏览器中复验首战。两条路线均未完成最终战。三幕首领在网页部署并开战、抽先攻、处理回合开始后，第 369、945、1,716 步的命令前缀与整局测试一致。后续可以合法村庄和探索选择进一步覆盖最暗首领。当时搁置的净化喷泉 Q-206 已于 2026-12-30 由 R-308 结案。

## 2026-12-13 四包对齐、立牌复核与两段式 Boss 部署

- 10–12 号 Boss 房并入 `packages/data/normalized/extension/warrens/room.json`，移除独立 `boss_rooms.json` 及多余的 `necroticFungusAreas` 字段，12 块房板统一 `usable: true`，`vvulf_higher.json` 补齐顶层 `combatReady` / `runtimeReady`。
- 使用 Wave 2 原始冲压板 PDF 导出 Leper / Antiquarian 四面去刀线立牌 PNG 并目视核对通过，`warrens-punchboard-print-art-map.json` 标记 `geometryVerified: true`、`pendingConfirmation: []`；任务、怪物、奇物、探索与房板五份网页卡图映射统一合流四包并修复 Warrens 01–06 房板页码偏移。
- 引擎补齐可选两段式 Boss 部署（旧命令日志继续严格单步回放）、拆分 `vvulf-higher.ts` / `higher-boss-entries.ts` / `hamlet.ts` / `encounter.ts`；网页补齐 9 个 Warrens Boss 部署按钮、`resolveBattleRoomTileId` 与桌面阶段地点标题映射。
- 验证：定向 Vitest、卡图索引校验、`pnpm lint`、`pnpm typecheck`、`pnpm build`、Playwright 生产预览 4 项及 Warrens / Cove 6 项冒烟全部通过。

## 2026-12-12 普通房与 I 级 Boss 发布状态

- 九张普通房的发布目录已标记效果可运行和区域已确认，规则继续由现行房间目录执行。旧 v1 完整快照读取时更新历史发布标记，然后继续严格比对回放。v2 紧凑快照使用现有规则状态投影。
- Swine Prince I、The Flesh I 和 Brigand Vvulf I 引用 10–12 号已核准板块，部署几何统一由板块目录提供。移除已过期的待审说明，旧沙盒保留 Wilbur 的 Support 开战行为。The Flesh II／III 的抽牌威胁由各自高等级目录登记。 [R-291](../rulings.md#r-291enraged-destruction-的触发与伤害) · [R-292](../rulings.md#r-292the-flesh-部位的回合末移动) · [R-297](../rulings.md#r-297bigger-troubles-的首只大型怪物与补位)
- `AGENTS.md` 已同步 Warrens 正式开放状态。原始冲压板复核与从开局贯穿三幕的整局存档验收留待单独安排。
- Warrens 定向测试 174 项、共享存档回归 14 项和两条网页存读档冒烟通过。类型检查、lint 和生产构建通过。

## 2026-12-12 最暗地牢入口与 Boss 房发布核对

- Standard 与 Stygian 混合地点的引擎验收使用已击败 Necromancer 与 Siren 的 III 幕检查点，执行 The Flesh III 的房间部署和开战，再从致胜流血前的检查点执行公开命令。覆盖第三场 Boss 胜利、3 XP、回村准备、唯一最暗任务抽签、最暗专用房间和怪物牌堆及补给骰。重放决胜后的命令可得到相同状态。 [R-191](../rulings.md#r-191) · [R-192](../rulings.md#r-192)
- 10–12 号 Boss 房清除过期的待审标记。10 Poisonous Waters 与 12 Barricades 保留已核准区域效果。11 Flesh Room 以空值表示无独立房间效果，部位部署由 Boss 脚本处理。
- 本地印刷渲染图已核对 Leper 与 Antiquarian 的正反面互换位置和可见 Rubine 轮廓。立牌原始冲压板 PDF 暂缺，绝对坐标与去刀线导出待源文件复核。
- Warrens、Cove 升幕与最暗入口定向测试共 35 文件、186 项通过。三个 Warrens Playwright 冒烟、类型检查、lint 和生产构建通过。

## 2026-12-12 普通房与村庄威胁收尾

- 普通 03 Trash Search 先结算疾病，再自选 6 份补给。普通 04 按首只新承受伤口锁定怪物，向 G 区定位，回合末在该区完全治疗。两版共用锁定时机，增益 2t 仅来自 Stygian 印刷卡。 [R-298](../rulings.md#r-298experiment-deposit-每轮首只受伤怪物)
- 普通 05 的 Putrid Sewerage 结算主动移动和位移经过的橙星，伤害固定为 3 点。Shinies 在绿星区无怪物时使用，按卡面支付补给、受腐蚀与选择饰品奖励。普通 06 先加伤再结算防御，只对命中的伤害攻击施加流血。普通 09 按英雄的当前负面怪癖判定，第四张怪癖先完成替换再结束回合。 [R-026](../rulings.md#r-026)
- Creeping Sickness 在英雄进入建筑后、服务前转移伤口。已在死门时用战役 RNG 掷一次死门骰。空白时继续服务，骷髅时完成建筑访问与当天该英雄的行动，按已有死亡与替补流程继续，未发生的服务无需付款。未访建筑与日末清除按进入下一天前的访问记录处理。 [R-005](../rulings.md#r-005)
- 新战役记录上述行为版本。既有命令日志按其起始版本重放。Warrens 与共享村庄定向 87 文件、478 项通过，最终房间专项 33 项通过。类型检查、lint、生产构建及两条首趟出征与存读档冒烟通过。
- 下一步是高阶混合地点战役至最暗地牢入口的连续验收，以及 Boss 房发布标记和立牌印核收尾。

## 2026-12-12 Stygian 正式战役

- 九张普通房按房号替换，沿用普通房牌堆、板块和部署。印刷正面 p1–9 与本地板块逐张核对，Swinery Stygian 的橙星为 C／D／I。10–12 号房沿用 Boss 房卡。 [房间审阅](../reviews/warrens-stygian-room-review-2026-11-28.md) · [R-274](../rulings.md#r-274stygian-房间可玩性无未确认部分即可玩)
- 房间规则覆盖回合末压力、腐蚀、负面怪癖与增益，敌方位移入区的腐蚀，Trash Search 的疾病与四份补给，Shinies 的补给支付、腐蚀与饰品，以及 Infected Weaponry 的按级加伤与流血。Shinies 按卡面两种奖励接线。I／II 级可抽高一级饰品或抽同级饰品并得 20 金，III 级只提供同级奖励。Experiment Deposit 按新伤口顺序锁定本轮第一只怪物，向 G 区定位，在该区结束回合时完全治疗并获得增益。 [R-298](../rulings.md#r-298experiment-deposit-每轮首只受伤怪物)
- 新 Stygian 存档使用九房规则版本，启用 Warrens I–III 级任务池、Boss 池和升幕。Swine Prince、Brigand Vvulf 与 The Flesh 四个部位的技能享有 +1 Crit。旧存档按起始版本继续回放。 [R-036](../rulings.md#r-036)
- 验证通过。Warrens、相关核心／Weald／Cove 及网页定向共 37 文件、183 项。最后一次夹具类型调整后房间测试复跑 27 项通过。类型检查、lint、生产构建和两条 Playwright 冒烟通过。浏览器覆盖 Standard／Stygian 首趟抽选、迫近威胁与保存重载。升幕用已达成战役条件的夹具验证 I→II 与 II→III。
- 04 的锁定时机已确认。本批已完成，后续按扩展顺序接续 Crimson Court。

## 2026-12-12 Brigand Vvulf III

- 核对 Warrens 大型怪物正面 p4 和 Boss Abilities 正反面 p6。按 Warrens 规则书第 3 页，12 号房由 111 Life、2 Dodge 的 Vvulf 从进攻姿态独自开战，每轮行动两次。Get Them! 与 Tower Shield 召唤核心包 III 级 Brigand Raider，Time’s Up! 的炸药桶对同区角色造成 20 点基础伤害。召唤时序、空间与落空处理沿用 [R-293](../rulings.md#r-293brigand-vvulf-i-的-get-them-召唤)。
- Brigand Onslaught 沿用 [R-294](../rulings.md#r-294brigand-ambush-i-的生成批次) 的 Brigand 范围和生成批次，对每名存活英雄施加 Mark 3t 与 Debuff 2t。进入 Boss 战后停用。Stolen Material III 使村庄建筑升级加价 10 金币。
- 新 II→III 升幕支持三位 Warrens III 级 Boss，已击败的对应身份从威胁池移除。旧升幕命令各自保留原牌池。数据已重新生成，II 级卡面字段一致。按 Kyries 要求，未运行测试、类型检查、lint 或生产构建。下一项是 Warrens Stygian 普通房替换。

## 2026-12-12 The Flesh III

- 核对 Warrens Boss Abilities 正反面 p18、中型怪物正面 p25／p28／p31／p34 和 Warrens 规则书第 4 页。11 号房的 Head、Bone、Heart、Butt 共享 155 Life，各行动一次；回合末按 [R-292](../rulings.md#r-292the-flesh-部位的回合末移动) 移动。四部位 Speed 按卡面修正为 2／2／3／3。
- Huge Troubles 在 Warrens 出征期间移出 I 级大型怪物，每场战斗优先从牌堆抽大型怪物，再按 [R-297](../rulings.md#r-297bigger-troubles-的首只大型怪物与补位) 处理指定怪物和补位。Infighting 若先弃到指定的 Swine Skiver，仍从这次弃牌取回指定实例，避免重复部署或回收。
- Creeping Sickness III 每日结束给每个未访建筑放 3 个伤口代币。村庄转移若需要死门骰，仍由既有入口拦截。新的 II→III 升幕可抽取尚未击败的 The Flesh III，旧命令保留各自牌池。
- 已重新生成发布数据，II 级卡面字段一致。按 Kyries 要求，未运行测试、类型检查、lint 或生产构建。下一项是 Brigand Vvulf III。

## 2026-12-12 Swine Prince III

- 核对 Warrens 大型怪物正面 p7、中型怪物正面 p22、Boss Abilities 正反面 p12，以及 Warrens 规则书第 3 页的专属房部署。10 号房部署 171 Life 的 Prince 与 23 Life 的 Wilbur，三张怪物先攻，Prince 每轮行动两次。Wilbur 受到攻击伤害后，Enraged Destruction 对存活英雄造成 18 点基础伤害，沿用 [R-291](../rulings.md#r-291enraged-destruction-的触发与伤害) 的触发与防护结算。
- Bestial Frenzy 在 Warrens 地牢内让 Beast 攻击伤害 +6，开打 Boss 战时停用。Uneasy Times III 使 Survivalist 每次少提供两颗补给骰，最低为零，沿用 [R-296](../rulings.md#r-296uneasy-times-ii-的-survivalist-补给骰) 的原价与扣减流程。
- 新 II→III 升幕命令可抽取尚未击败的 Swine Prince III，并使用正式 Face the Threat、击败登记与 III 幕回村流程。旧命令沿用原牌池。重新生成的 II／III 战斗与能力字段和已发布数据一致，本批更新了可用性标记。
- 按 Kyries 要求，本批未运行测试、类型检查、lint 或生产构建。下一项是 The Flesh III。

## 2026-12-12 Drums of Doom

- 按 Warrens 任务正面 p15，巢穴固定部署 Swine Drummer，随后第一只怪物获得 Guard 4t。携带者死亡时，剩余 Guard 按进攻、防御、远程、支援顺序移交。鼓手激活时，所有存活怪物获得两堆 Buff 2t。每清一个巢穴得 1 XP。新升幕版本开放 p11–15，历次版本保留各自的牌序。
- 本批已生成发布数据，按要求未运行测试或其他验收命令。Warrens 15 张普通任务均已接通，下一项是 III 级 Boss。

## 2026-12-12 Infighting

- 按 Warrens 任务正面 p14，选前进路线时可揭示一间相邻房，前往已揭示的巢穴直接入房。巢穴固定部署 Swine Skiver，首轮把英雄先攻置顶，每清一个巢穴得 1 XP。新版本在村庄提供 p11–14。
- 本批已生成发布数据，按要求未运行测试或其他验收命令。下一项是 Drums of Doom。

## 2026-12-12 Foul Arsenal

- 按 Warrens 任务正面 p13，三个目标房固定使用 06 号房。英雄在该目标房战斗中进入死门时结算疾病，沿用疾病免疫、重复感染与怪癖替换流程。每清一个目标房得 1 XP。新版本在村庄提供 p11–13。
- 本批已生成发布数据，按要求未运行测试或其他验收命令。下一项是 Infighting。

## 2026-12-12 Alpha Swine

- 按 Warrens 任务正面 p12，巢穴固定部署 II 级 Swinetaur，随后按核心规则书第 17 页补齐姿态。巢穴内 Warrens 当地怪物 Crit +1，每清一个巢穴得 1 XP。新版本在村庄提供 p11–12。
- 本批已生成发布数据，按要求未运行测试或其他验收命令。下一项是 Foul Arsenal。

## 2026-12-12 Deep in the Warrens

- Warrens 任务正面 p11 的离房弃补给已接入。探索和原路返回在移动完成、目标房效果开始前选择弃掉一颗公共补给骰；从房间全员同意撤离时在任务结算前弃骰。起点与灰点无离房效果，公共补给为空时跳过。离房顺序参照核心规则书第 14–15 页及[核心规则规格 §5.3](../spec/core-rules-spec-v0.3.md#53-导航循环-r14)。
- 新 II→III 升幕命令可为已启用 Warrens 正式任务的 Standard／Radiant 战役开放 p11，村庄按地点抽选，出征使用 III 级当地及通用怪物池。任务每清理两间房得 1 XP，最多 3 XP。旧升幕命令沿用原任务池。
- 本批重新生成发布数据，按 Kyries 要求未运行测试、类型检查、lint 或生产构建。下一项是 Alpha Swine 的巢穴 Swinetaur 部署与 Warrens 怪物 Crit 修正。

## 2026-12-11 Warrens III 级怪物池与任务底栏

- 按 Warrens 规则书第 3 页的地点组牌规则，以及中型怪物正面 p18／p19 的 Back 标识，III 级地点牌堆由同级通用怪物和两张 Swine Skiver 组成。两张牌各有独立实例，共用核准战斗卡，从后排占一格。出征目录、实例反查和普通战斗准入已支持该版本。
- 对照任务正面 p11–15 与核心规则书第 15 页。Deep in the Warrens 的两枚目标房改为宝藏房，Infighting 的一枚目标房改为宝藏房，Drums of Doom 改为 1 暗房、2 奇物、3 巢穴、2 陷阱。Alpha Swine 与 Foul Arsenal 的底栏、五张牌的 XP 行均与卡面一致。发布构建逐张核对分布和 XP。
- 五张任务仍待各自特殊规则接线后开放。下一批从 Deep in the Warrens 的离房弃补给与 II→III 升幕任务池开始。本批重新生成了数据，按 Kyries 要求未运行测试、类型检查、lint 或生产构建。

## 2026-12-11 Brigand Vvulf II

- 核对 Warrens 大型怪物正面 p3、Boss Abilities 正面 p2／p5 和背面 p5。按 Warrens 规则书第 3 页的 Vvulf 开战布置，12 号房由 Vvulf II 从进攻姿态独自开战，洗入两张怪物先攻，每轮行动两次。战斗卡为 88 Life、1 Dodge。
- Get Them! 和 Tower Shield 改召唤 Brigand Cutthroat。Get Them! 在选中区域放桶，同区角色受 Time’s Up! 的 15 点基础伤害。召唤、落空和容量结算复用 [R-293](../rulings.md#r-293brigand-vvulf-i-的-get-them-召唤) 与 [R-294](../rulings.md#r-294brigand-ambush-i-的生成批次) 的同类处理。
- Brigand Assault 在 Warrens 地牢内按生成批次给每名存活英雄施加 Mark 2t 和 Debuff 1t，进入 Boss 战时停用。Stolen Material II 使村庄建筑升级贵 7 金。新 I→II 升幕加入未被击败的 Vvulf II，旧命令保留原牌池。
- 按 Kyries 要求，本批只实现，未运行测试、lint 或构建，已启动的类型检查已终止。下一步进入 III 级内容的印核与接线。

## 2026-12-11 The Flesh II

- 核对 Boss Abilities 正反面 p17、Warrens 中型怪物正面 p24、p27、p30、p33 及 Warrens 规则书第 4 页。新升幕版本把 II 级描述卡加入正式牌池，11 号目标房部署 Head、Bone、Heart、Butt。四部位共享 123 Life，每部位每轮行动一次，回合结束按 [R-292](../rulings.md#r-292the-flesh-部位的回合末移动) 移动。Creeping Sickness II 每日结束往每个未访问建筑放 2 个伤口代币。
- [R-297](../rulings.md#r-297bigger-troubles-的首只大型怪物与补位) 确认先抽并部署大型怪物，再依序部署放得下的任务或奇物指定怪物。补位牌不足时，将本次找大型怪物弃掉的牌洗回补位。
- 按 Kyries 要求，本批未运行测试。村庄转移伤口若需要死门骰，仍由现有村庄入口拦截。下一项是 Brigand Vvulf II。

## 2026-12-10 Swine Prince II

- 核对 Warrens 大型怪物正面 p6、中型怪物正面 p21、Boss Abilities 正反面 p11 和 Warrens 规则书第 3 页。10 号房正式布置 Swine Prince II 与 Wilbur II，三张怪物先攻，其中 Prince 两次行动。Wilbur 受到攻击伤害时，Enraged Destruction 对存活英雄造成固定 12 点基础伤害，沿用 [R-291](../rulings.md#r-291enraged-destruction-的触发与伤害) 的触发和防护结算。
- 新 I→II 升幕选项可抽取 Swine Prince II，已经击败 Swine Prince 的战役移除其描述卡。Bestial Bloodlust 在 Warrens 地牢内使 Beast 攻击伤害 +4，进入 Boss 战时翻面停止。Uneasy Times II 按 [R-296](../rulings.md#r-296uneasy-times-ii-的-survivalist-补给骰)，Survivalist 原价支付、每次少提供一颗补给骰。旧升幕日志沿用原牌池。
- 固定种子实际出征、击败 Vvulf I 后抽到 Swine Prince II 的升幕日志可严格重放。受控 II 幕进度验证 Face the Threat 选卡、正式板块和先攻、Boss 胜利回村发放 3 XP、进入 III 幕的遗迹牌堆。下一批核对 The Flesh II，之后接 Brigand Vvulf II。
- Warrens 数据、引擎及 Survivalist 定向测试通过 155 项，Warrens Playwright 冒烟通过 2 条，类型检查、lint 和生产构建通过。

## 2026-12-10 A New Breed 条件免疫

- 核对 Warrens 任务正面 p10 与核心规则书第 20–21 页。任务战斗中的 Warrens 当地怪物免疫目标施加的持续状态和 Shuffle。自身效果仍按原技能结算，通用怪物沿用各自的抗性和免疫。每清一间巢穴得 1 XP。
- 新 I→II 升幕可抽到全部五张 Warrens II 级普通任务，原有任务池版本按原牌序重放。战役命令严格重放至 p10 出征和补给；受控巢穴战斗验证当地怪物获免疫、回村发放 1 XP。定向测试覆盖全部持续状态、目标与自身 Shuffle，以及通用怪物。
- Warrens 与共享位移回归共 36 个文件、199 项通过，两条既有 Warrens 网页冒烟无重试通过。lint 和生产构建通过，构建仍有大分块警告。
- 下一批核对 Warrens II 级 Boss 的正式升幕与出征接线。III 级任务和 Stygian 另行处理。

## 2026-12-10 Bait Them Out 诱敌

- 对照 Warrens 任务正面 p8，已接开局额外 3 Food，验证加入公共池时不消耗额外骰子。构建器核对 d10 增援三段与印刷一致。
- [R-295](../rulings.md#r-295bait-them-out-的-random-room) 结清 Q-WARRENS-50。空房每次诱敌消耗 1 Food，队伍留在原节点，从房间牌堆顶抽战场，立即部署 III 级 Swine Skiver 及 d10 指定的 0、2 或 3 只普通或小型增援。可以在同一空房重复诱敌。每击杀一只 Skiver 得 1 XP，最多 3 XP。
- 新 I→II 升幕可抽到 p8，旧任务池按原序重放。回放校验覆盖正式选卡和补给。受控战斗覆盖在同一空房连续诱敌两次、按牌堆顶换战场、牌堆回收及回村发放 2 XP。下一步接 p10《A New Breed》的当地怪物状态免疫。
- 32 个定向测试文件共 148 项通过，含增援骰的六个边界值。两条既有 Warrens 网页冒烟无重试通过。类型检查、lint 和生产构建通过。

## 2026-12-10 Carrion Infestation 目标房

- 复核 Warrens 任务正面 p7。目标房从 II 级牌堆取 p16 参考实例部署 Large Carrion Eater，再用两张 I 级 Carrion Eater 任务组件填满姿态。普通房沿用原房间牌堆。定向测试覆盖四个姿态位、指定实例及未入场牌保留。
- [Q-WARRENS-49](../rulings.md#q-warrens-49carrion-infestation-的原位替换与先攻) 确认战中 Large Carrion Eater → Carrion Eater → Maggot 在原区域、原姿态立即替换，沿用本轮行动资格。只剩活着的 Maggot 时立即获胜，每清一间目标房得 1 XP。新 I→II 升幕可抽到 p7，原有两种 II 级任务池版本按原序重放。
- 战役命令严格重放到出征、补给完成。受控目标房测试验证原位替换、同批替换、先攻和 RNG 游标、只剩 Maggot 时获胜、组件回收和回村发放 1 XP。30 个 Warrens 定向文件共 137 项通过，两条网页冒烟无重试通过，lint 和生产构建通过。下一步处理 p8《Bait Them Out》的食物诱敌、随机房间和专属部署，然后接 p10。

## 2026-12-10 Ringleaders 09 号目标房

- Warrens 任务正面 p6 的三个目标房都使用 09 号 Foul Throne。按核心规则书第 17 页及中型怪物正面 p18 的 Back 标记，III 级 Swine Skiver 占支援端一格。II 级 Large Carrion Eater 用当地牌堆的 p16 参考实例，按大型怪物正面 p8 从进攻端占两格。剩下一格从同级地点牌堆随机补一只普通或小型怪物。按核心规则书第 25 页回收牌套，下一间目标房可复用同一批组件。
- 击杀该房的 Swine Skiver 当即结束战斗。每间目标房只有在击杀 Skiver 后取胜才计入 XP，每次 1 XP，最多 3 XP。新 I→II 升幕命令让村庄 II 级 Warrens 任务池包含 Ringleaders 与 Mapping the Sewers，历史命令继续按原池重放。
- 战役命令严格重放至 Ringleaders 出征补给完成。三个受控战斗分别验证 09 号部署、仅击杀同伴不结束、Skiver 阵亡即胜利、怪物牌堆回收及回村发放 3 XP。29 个 Warrens 引擎与数据测试文件共 135 项通过，既有两条 Warrens 网页冒烟无重试通过。生产构建仍有大分块警告。
- 下一步接 p7《Carrion Infestation》的怪物替换、战斗结束和先攻接续，之后处理 p8、p10。II 级 Warrens Boss、III 级内容及 Stygian 另行接线。

## 2026-12-10 II 级怪物牌堆与 Mapping the Sewers

- Standard／Radiant 战役可在 I→II 升幕后从村庄抽选 Warrens 任务正面 p9《Mapping the Sewers》。按核心规则书第 15 页处理房间探索，累计每清 2 间房得 1 XP，最多计 6 间房。正式升幕命令记录 II 级任务池版本，既有命令按原任务池和随机数游标重放。
- 按 Warrens 规则书第 3 页构建 II 级普通怪物牌堆。当地牌为中型参考卡正面 p16／17，分别调用大型战斗卡正面 p8 Large Carrion Eater 和 p1 Swinetaur，两张均从进攻端占两格。通用怪物按 II 级纳入，地点继续使用 Warrens 房卡和奇物。
- 明亮模式种子 13 从 Vvulf I 回村存档分两路验证升幕。历史命令仍进入遗迹，新命令可抽到 p9，检查两张当地实例和同级通用实例，并实际部署 Swinetaur。清 3 间房回村发放 1 XP，出征和回村均严格重放。33 个定向文件共 149 项通过，既有两条 Warrens 浏览器冒烟无重试通过。类型检查、lint 和生产构建通过，构建仍有大分块警告。

## 2026-12-10 I 幕连续战役验收与 II 级印核

- 明亮模式种子 13 从首趟抽选出发，用 468 条公开命令结算两趟普通出征、击败 Brigand Vvulf I、回村领 3 XP、升幕并从村庄进入首趟 II 级遗迹任务。回归分别在 Face the Threat 出征、Boss 回村领完 XP、II 级出征时严格重放累积日志，三处均从实际命令状态接续。
- 核对 Warrens 任务正面 p6–10，按核心规则书第 15 页验证底栏房间图标，并从 XP 行核对计分。p7《Carrion Infestation》改为 3 目标、1 空房、2 暗房、2 陷阱，每清 1 个目标房得 1 XP。p9《Mapping the Sewers》没有特殊规则，分布为 1 空房、1 暗房、1 奇物、2 宝藏、2 巢穴、1 陷阱，每清 2 房得 1 XP，规则已核对。p6、p8、p10 的原分布和 XP 均与印刷一致。
- 中型怪物正面 p16／17 分别为 Large Carrion Eater 与 Swinetaur 的 II 级牌堆参考卡。两张均印 Front／Large，并指向相应大型战斗卡正面 p8／p1。已按参考卡发布 p17，战斗字段继续取独立大型战斗卡。
- Warrens 引擎、数据及网页卡图定向验证共 30 个文件、135 项通过。Node 24.21.0 下类型检查、lint 和生产构建通过。构建仍有大分块警告。
- 下一步用这两张参考卡与同级通用怪物建立 Warrens II 级牌堆，接通《Mapping the Sewers》的村庄入口、回村 XP 和存档重放。p6–8、p10 仍需各自的专属规则接线，III 级任务保留后续印核。

## 2026-12-10 Brigand Vvulf I

- Warrens 规则书第 3 页规定 Vvulf 独自从进攻姿态开战，洗入 2 张怪物先攻与 4 张英雄先攻。Barrel O’Bombs 是独立模型，无战斗卡、不占区域容量，英雄不能选它为目标。板块背面 p6 的橙星在 E 区，印有 3 个容量点，已修正原登记的 4。房卡正面 p12 的 Barricades 已接入共用区域进入结算，英雄每次进入橙星区域承受每地牢等级 2 点直接伤口。
- 大型怪物战斗卡正面 p2 核对了 66 Life、0 Dodge、2 Speed、抗腐蚀与流血、免疫眩晕与位移。支援位固定 Get Them!；其余三姿态共用 1–5／6–7／8–10 三段选招，依次为 Get Them!、Tower Shield、Warcry。能力正面 p4 确认 Time’s Up! 在炸药桶在场时替代本次技能，移除炸药桶并对同区所有角色造成 10 点伤害。Tower Shield 使 Vvulf 获得 Guard 1t 并召唤一名 Brigand Fusilier，未指定区域，按核心规则书第 31 页及 [R-034](../rulings.md#r-034)、[R-271](../rulings.md#r-271召唤入场空间不足时的连锁挤占q-189) 处理。
- [R-293](../rulings.md#r-293brigand-vvulf-i-的-get-them-召唤) 结清 Q-WARRENS-32。Get Them! 按 Crowded 选出的区域放置召唤物。落空也执行召唤，Fusilier 未入场仍放桶，已有一桶时保留原区域。Tower Shield 按首空姿态召唤，Time’s Up! 移除桶并结算同区角色所受伤害。
- [R-294](../rulings.md#r-294brigand-ambush-i-的生成批次) 修订 Q-WARRENS-48。核心包的五种 Brigand 都能触发 Brigand Ambush，每个生成批次施加一次 Mark 1t。Vvulf 召唤时按自身等级限制上限。新增覆盖五种怪物分别触发、混合批次、低级召唤及高等级拒绝的断言，Vvulf 定向与战役回放共 7 项通过。Stolen Material I 建筑付费升级增加 4 金币。
- 验证覆盖房卡与板块目录重建、Barricades 的等级结算、Get Them! 全落空和召唤无空间、Time’s Up! 同区双方受伤、Boss 阵亡清场与击败登记、Brigand Ambush 批次标记，以及 Vvulf 首抽严格重放。31 个定向文件、147 项测试和两条无重试 Warrens 网页冒烟通过。
- 12 号房接通 Vvulf I 部署、两次行动、技能和战后交接。新建战役用独立命令字段把 Vvulf I 加入威胁池，旧有两位 Warrens Boss 的抽取牌序保留。
- I 幕真实战役日志已在本页上方验收，接续 II 级内容。

## 2026-12-10 I 级 Boss 正式威胁与升幕

- 新建 Standard／Radiant 战役按 Warrens 规则书第 3 页及核心规则规格 §1.3、§2.3–2.4，将 Swine Prince I 与 The Flesh I 描述卡加入已选地点的 I 级迫近威胁池。通过独立的抽取命令字段启用，已有命令日志继续按原牌序和 RNG 游标重放。地牢侧威胁沿用 [R-273](../rulings.md#r-273跨地点迫近威胁的地牢侧能力边界)。
- 两趟普通任务结算后，村庄按当前威胁提供 Face the Threat，绑定 Warrens 牌堆与对应的 10／11 号专属房。回村按核心规则书第 11、30–31 页结算 3 XP，校验击败记录并推进 II 幕。当前 II 幕使用已开放地点的任务及威胁，若从 Warrens 回村则切入遗迹怪物池，保留仍适用的通用怪物实例和永久移出记录。
- 定向场景覆盖两位 Boss 的抽取、严格读档与正式村庄出征，以及 The Flesh I 击败后回村、升幕和 II 级遗迹出征沿用升幕牌序。升幕场景使用受控战斗起点和已完成的普通任务记录。Warrens、Cove、Weald 及网页定向共 32 个文件、158 项通过，最后一轮出征衔接修改后复跑 20 项通过。Node 24.21.0 下类型检查、lint、生产构建及两条无重试 Warrens 浏览器冒烟通过，构建仍有大分块警告。
- 待办：接 Brigand Vvulf I、12 号房、Fusilier 与 Barrel O’Bombs，再补齐 I 级完整战役验证。II／III 级待确认规则和 Stygian 继续按原顺序处理。

## 2026-12-09 主干检查与下一步

本轮检查以 `main` 的 `088cfe12` 为基线。首个里程碑是在网页战役中从村庄抽选并完成一条 I 级 Warrens 普通任务，回村结算后能从存档重放。

### I 级准入第一批

- 以 Warrens 任务正面 p1–2 对照核心规则书第 15 页房间图例。Pork Chop 的红色怪物头像为 3 个巢穴，每清理 1 个得 1 XP。Explore the Sewers 的火把为 1 个黑暗房，每清理 2 个房间得 1 XP。两张均无特殊规则行，房间数量与现行登记一致。Q-WARRENS-01／02 完成印核，发布卡标记已核准。p3–5 保留待确认状态。牌堆组成依据 Warrens 规则书第 3 页 How to Use 第 2–5 项。 [R-110／R-111](../rulings.md#r-110)
- 已查看 I 级怪物正面 p1–15，五种当地怪物各 3 份，同种副本的战斗字段一致。代表页 p1、4、7、10、13 与现有审阅数据核对了主要属性、抗性／免疫及攻击行。
- 定向 Vitest 22 个文件、91 项通过，含两张任务的构建重现与核准状态校验。类型检查和 lint 通过。

### I 级怪物战斗与出征牌堆

- 任务卡核准已提交（`077c6f45`）。五种当地怪物的七个技能沿用现有审阅字段和通用战斗原语。定向用例覆盖 Swine Wretch 命中致病、Swine Drummer 的四目标上限，以及 Carrion Eater 对标记目标的额外伤害与 Blight。
- 村庄出征目录按 Warrens 规则书第 3 页 How to Use 第 3 项组合 15 张当地与 31 张通用 I 级怪物卡，按印刷页分配实例，测试前后排部署和实例到战斗卡的对应关系。已存的单任务沙盒依旧按通用牌堆重放。下一批接通村庄任务抽选，优先验证 Pork Chop 的实际出征、战斗、回村及存档回放，再用 Explore the Sewers 覆盖奇物房。
- 跨地点回归 165 个文件通过，1,703 项通过、2 项跳过。共有 9 项失败，都在 `077c6f45` 基线复现。类型检查、lint 和生产构建通过，构建报告大分块警告。

### I 级正式普通出征

- 怪物接线已提交（`0b4466ec`）。新建 Standard／Radiant 战役在启用 Warrens 时提供独立 I 级任务堆，按 Warrens 规则书第 3 页 How to Use 第 2 项支持本地抽两张或两地各抽一张。当前正式池为 Pork Chop 和 Explore the Sewers，支持首趟和村庄抽选。旧存档继续使用原先的任务池。混选 Cove／Weald 时，其已接通的 Boss 仍可进入威胁池。
- 固定种子 3 和 7 走公开命令，从遗迹回村后抽选 Pork Chop，由混合怪物池部署 Warrens 当地怪物，清理巢穴、回村发放 1 XP，并严格重放命令日志。当地怪物入战校验匹配地点牌堆、实际印刷实例和已获批的战斗字段。浏览器冒烟覆盖与 Cove 混选时的首趟抽选、迫近威胁、补给、保存及重载。
- 定向回归 29 个文件、125 项通过。固定当前正式任务牌序后，任务数据和战役回放的 9 项定向测试复跑通过。类型检查、lint、生产构建和无重试 Playwright 冒烟通过。构建仍有大分块警告。
- 正式出征已提交（`0b7ddf5a`）。本工作区复验 25 个文件、126 项通过，含 Warrens 数据、引擎、Cove 战役和共享奇物。Node 24.21.0 下类型检查、lint、生产构建及无重试 Playwright 冒烟通过。构建仍有大分块警告。

### Explore the Sewers 奇物房与 I 级剩余任务印核

- 根据核心规则书第 15 页，走正式首趟命令验证有守卫和无守卫的奇物房。固定种子 1 和 3 从 8 张通用、16 张当地奇物组成的牌堆抽到当地卡，选择处理英雄、发放金币、清房并只弃牌一次。覆盖奇物英雄待选和回村授予 2 XP 后的严格存档重放。
- 种子 5 在怪物回合开始遭遇致死状态。正式出征的 Rotten Food Store 改为在状态结算后应用房间效果，再继续通用阵亡、补位和回合收尾。使用现行混合怪物来源标记启用，旧沙盒沿用历史回放流程。
- **p003 Family Trinkets。** 正面 p3 按核心规则书第 15 页图例核得 1 空房、1 黑暗房、2 奇物、3 巢穴、1 陷阱。现行登记多出 1 宝藏房。巢穴限定带战利品箱的房间，每巢穴首次开箱获 II 级饰品。回村最多交还 3 件本次地牢取得的 II 级饰品，每件 1 XP。需实现房间牌筛选、逐巢穴首次开箱、饰品来源追踪和回村待选。
- **p004 Worm Squash／p005 Disarm Them。** 正面 p4–5 都印有 3 目标、1 黑暗、1 宝藏、3 陷阱，现行各多登记 1 空房。p4 的旁置房号为 08，开战部署 II 级 Large Carrion Eater，按击杀计 XP。p5 的旁置房号为 06，按清理目标房计 XP，仍需核准限定怪物的图标语义。
- Warrens、Cove 和共享战斗／奇物定向回归 29 个文件、162 项通过。类型检查、lint、生产构建及无重试 Playwright 首趟出征冒烟通过，构建仍有大分块警告。
- 下一批处理 p003 的印刷分布、巢穴开箱与饰品交还。p004–p005 的旁置目标房随后接入。Warrens Boss 和 Stygian 依原阶段推进。

### Family Trinkets 单任务出征

- Warrens 任务正面 p3 与核心规则书第 15 页核对后，纠正暗房图样并移除误录的宝藏房，现可匹配八槽 QuestMap。旧 p003 定义有九枚代币，自开通单任务入口起便无法选图，正式池也从未提供 p003。现有 p001–p002 战役继续使用原任务池和牌序。
- 巢穴从现有房间牌堆抽首张带宝箱的房间牌。根据任务正面 p3 和核心规则规格 R17–R18，巢穴首次拾取消耗一次交互行动、移除宝箱并从 II 级饰品牌堆抽牌，后续箱按普通奖励结算。回村前可选择保留饰品，或交还仍持有的本次出征所获 II 级饰品，每件计 1 XP，至多 3 件。XP 在回村流程结束时发放。种子 3 通过公开命令实走开箱、装备、交还和回村，严格回放拾取待选、交还待选及回村档。
- 30 个文件、131 项定向测试通过，覆盖 Warrens、Weald Lost Supplies、共享战利品、饰品、回村和紧凑存档。类型检查、lint、生产构建及原 Warrens 首趟抽选 Playwright 冒烟通过。构建仍有大分块警告。
- 单任务接线已提交（`b855bbf3`）。

### Family Trinkets 正式抽选

- 新建 Standard／Radiant 战役按 Warrens 规则书第 3 页 How to Use 第 2 项，从包含 p001–p003 的地点 I 级任务堆抽选。首趟、村庄和混合地点使用同一牌堆版本。已保存的两张牌战役继续按原牌序与洗牌次数重放，历史单任务存档也保留原入口。
- 新战役按回村实际结算记录决定何时应出征 Face the Threat。固定种子 1 覆盖首趟 Family Trinkets，以及先在遗迹完成回村、再从村庄抽到 Family Trinkets 的路线，验证开箱、交还、发放 XP、待选重载和两趟普通任务后准确提供 Boss 任务。I 级任务按对应存档版本退役。
- Warrens、Cove 与共享首趟抽选、出征、回村及升幕定向回归 31 个文件、130 项通过。类型检查、lint、生产构建及无重试 Playwright 首趟 Family Trinkets 抽选、出征和重载通过。构建仍有大分块警告。
- 正式抽选已提交（`84df2540`）。

### Disarm Them 正式出征与 Worm Squash 目标房

- 核对 Warrens 任务正面 p4–5 与核心规则书第 15 页。两张卡各为 3 目标、1 黑暗、1 宝藏、3 陷阱。移除误识为额外空房的暗房数量角标，恢复八槽 QuestMap。旧 p004／p005 分布自单任务入口开通起就无法选图，前两版正式任务池也都未包含这两张卡。
- Disarm Them 正面 p5 的黑色野猪图样与 Warrens 怪物旗帜同形，对应核心规则书第 9 页的地点标志。目标房使用旁置 06 号板块，只由 Warrens 当地 I 级怪物填满姿态。未生成的通用实例仍留在牌池。每清一间目标房得 1 XP。新 Standard／Radiant 战役加入 p005，保留两张、三张历史任务池的独立牌序。 [R-241 同类图样与地点限制](../rulings.md#r-241)
- Worm Squash 的 08 号板块已旁置。到达目标房可保存重载，部署停在指定 II 级 Large Carrion Eater，避免用普通怪物代替。大型战斗卡正面 p8 的 33 Life、1 Dodge、流血和位移抗性、腐蚀免疫，以及 Weaken Prey、Tentacle Devour 的印刷数值与现有登记一致。**Q-WARRENS-04** 待确认指定怪物应先放再补满、替换普通牌、还是单独部署，以及三个目标房是否复用同一大型组件。核心规则书第 17 页给出普通布置，Weald R-247 仅裁定类似措辞的 Crone 任务。下一批明确部署程序，接战斗卡准入、击杀 XP 和正式出征。
- 定向回归 31 个文件、122 项通过。正式 Disarm Them 连续清理两间 06 号目标房、回村发放 2 XP 并严格重放。Worm Squash 的 08 号房停点也通过存档重放。类型检查、lint、生产构建及无重试浏览器首趟出征重载通过，构建仍有大分块警告。

### Worm Squash 正式出征

- [R-290](../rulings.md#r-290warrens-p004-worm-squash-套用修订后的-r-247) 结清 Q-WARRENS-04。三个目标房都使用旁置 08 号 The Gutter。每次开战先在进攻端部署占两格的 II 级 Large Carrion Eater，再用 I 级怪物补满其余格。任务组件战后可复用，与普通怪物牌堆分开回收。
- XP 按 Large Carrion Eater 的击杀记录结算，每只 1 XP，至多 3 XP。首趟固定种子 1 走同一命令日志完成三间目标房，核对任务组件复用、正式怪物池守恒、部署停点续读及回村发放 3 XP。新战役启用五张任务池，已保存的两张、三张、四张任务池按原牌序重放。
- Warrens、Weald 和共享战役定向回归 31 个文件、121 项通过。生产构建及无重试浏览器首趟抽到 Worm Squash、出征、保存重载均通过。构建仍有大分块警告。

### I 级普通出征收尾

- Playwright 固定种子 3 从遗迹回村存档开始，经村庄正式抽选进入 Disarm Them，清理一间旁置目标房，回村发放 1 XP 并保存重载。长战斗使用公开命令通过网页运行时执行。与首趟 Worm Squash 抽选、出征和重载合计两条无重试冒烟通过。
- 下一步接通 Swine Prince／Wilbur 和 The Flesh 的正式战役部署与威胁，再接 Brigand Vvulf 和升幕。

### I 级 Boss 开战与威胁复核

- Warrens 规则书第 3 页规定 Swine Prince 从进攻位开战，Wilbur 从远程位开战。10 号房开战钩子使用板块怪物部署点，洗入 3 张怪物先攻，Prince 每轮 2 次、Wilbur 每轮 1 次。旧沙盒的支援位和原先攻保留供重放。
- Warrens 规则书第 4 页规定 Flesh 的 Head／Bone／Heart／Butt 各占一个姿态，依次为进攻／防御／远程／支援。11 号房开战钩子从板块怪物部署区放置，沿用共享 Life，四部位各一张先攻。Flesh 的首抽过滤只适用于 II／III 级。I 级 Big Troubles 按能力卡背面 p16 与核心规则书第 21 页给新生成的 Large 施加 Buff 2t，正式威胁按地点生效，旧直接指定威胁的沙盒按原 Guard 重放。 [R-273](../rulings.md#r-273跨地点迫近威胁的地牢侧能力边界)
- Swine Prince 的固定范围反击与 Flesh 的回合末移动原待 Q-WARRENS-46、47，现已由 R-291、292 结清。怪物正面 p5 的第三招为 Wild Flailing，与能力卡上的反击分开结算。
- 正式 Boss 威胁抽取、专属房间入口和 I→II 幕胜负交接仍待接线。下一批优先核准 Swine Prince／Wilbur 与 Flesh 的逐招投影、回合末效果，再接 Vvulf 的 Fusilier、Barrel O’Bombs 与升幕。
- Warrens 数据／引擎、共享威胁和升幕定向回归 30 个文件、143 项通过，类型检查、lint 和生产构建通过。
- Swine Prince 和 Wilbur 的普通攻击接入核准目录。10 号房按两张战斗卡的 d10 表选招，包括 Wilbur 的 End These Two，以及 Prince 对 Mark 目标的条件加伤。旧沙盒的强制 Mark 和反击分支保留供重放。

### I 级 The Flesh 部位招式

- 核对 Warrens 中型怪物正面 p23、p26、p29、p32 和 Warrens 规则书第 4 页。11 号房开战载入四张战斗卡，四个姿态均固定使用各部位唯一的技能，无选招骰。Head、Bone、Butt 通过通用攻击流程结算流血、眩晕和腐蚀。旧沙盒仍使用其存档中的卡牌目录。
- Heart 的 Sanguine Stroke 按核心规则书第 19–20、24 页，选择最近的合法怪物，同区按姿态优先，射程 0 时可选自身。按目标 Dodge 判定，普通命中治疗 6、暴击治疗 11，四部位同步共享伤口。
- Warrens 数据与引擎、共享怪物技能和目标定向回归 32 个文件、280 项通过。类型检查、lint 和生产构建通过，构建仍有大分块警告。
- 四部位招式已提交（`fe96a533`）。

### I 级 The Flesh 共享生命与清场

- 按 Boss 能力卡正面 p16 的 One Body 与核心规则书第 20、24 页，11 号房的回合开始流血、腐蚀和怪物攻击受到的反击在通用伤亡入口同步共享伤口。状态代币各自保留，仅当前部位消耗。共享生命耗尽时四部位在同一次结算退出战斗，按通用胜利规则清空剩余先攻。
- Warrens 数据与引擎、共享怪物战斗定向回归 32 个文件、283 项通过。类型检查、lint 和生产构建通过，构建仍有大分块警告。
- 旧沙盒保留原回合开始分支。

### I 级 The Flesh 多目标伤口

- 按 Boss 能力卡正面 p16 的 One Body 和核心规则书第 19 页，英雄技能共用一次掷骰，对每个部位分别判定命中与伤害，再将实际增加的伤口合计到共享生命。用 Flashing Daggers 覆盖双命中、一道落空，以及两个部位的伤害合计致死并清除四部位。11 号房以外沿用历史同步路径。
- Warrens 数据与引擎、共享多目标技能、战斗饰品和治疗定向回归 30 个文件、220 项通过。类型检查、lint 和生产构建通过，构建仍有大分块警告。
- 正式威胁抽取目前接入遗迹、Weald 和 Cove。Warrens 接续时须同步处理确定性的抽取牌序、专属 Boss 房部署、击败登记和 I→II 幕升幕。

### I 级 Swine Prince 与 The Flesh 补裁

- 10 号房中，Wilbur 受到攻击伤害时触发 Enraged Destruction。存活的 Prince 以固定 6 点基础伤害自动命中全体存活英雄，按各英雄的防御、Riposte 与 Protection 结算，无攻击骰。环境和持续状态造成的伤口无需反击。 [R-291](../rulings.md#r-291enraged-destruction-的触发与伤害)
- 11 号房其他 Flesh 部位在当前部位结束回合时按姿态轨次序各走 1 格。先移动者占用容量，之后无合法最短路下一格的部位留在原地。多个同样短且有空位的落点以种子随机选择。 [R-292](../rulings.md#r-292the-flesh-部位的回合末移动)
- Warrens 数据、引擎及共享攻击定向回归 31 个文件、211 项通过。Swine Prince 专项另复验 Wilbur 受 Riposte 后触发。类型检查、lint 和生产构建通过。
- 下一批接正式 Boss 威胁抽取、专属房入口及升幕。

### I 级 The Flesh 专属房入口

- 已提交上一批补裁和多目标伤口（`b121cedb`）。本批为已确定为 The Flesh I 的 Face the Threat 出征接入 Warrens 普通地牢牌堆和 11 号专属目标房。目标房使用现有调度命令部署，按 Warrens 规则书第 4 页及核准板块生成开战姿态和先攻。部署保留普通房间牌序、怪物牌池及游标。
- 专项验收从构造好的正式出征计划走公开命令，覆盖不匹配威胁拒绝、11 号房部署、开战时停止威胁、持续伤害击败四部位、返回地图及击败登记。命令链从出征计划开始。
- Warrens 数据与引擎、Cove 战役和村庄定向回归 29 个文件、125 项通过。Weald 与 Flesh 专项复验 13 项通过。类型检查、lint 和生产构建通过，构建仍有大分块警告。
- 已对照 10 号房卡正面 p10 与板块背面 p5。Poisonous Waters 的橙星在 E、F 两区，英雄进入时施加腐蚀 1／3t。怪物部署 B 区原图印 5 个容量点，现行几何登记为 4。下一批校正 B 区容量并实现两处橙星效果，随后接威胁抽取和升幕。当前牌池范围沿用原版本。

### I 级 Swine Prince 专属房入口

- Flesh I 目标房批次已提交（`0179ea6f`）。本批将 10 号板块 B 区修正为 5 个容位，并让已确定为 Swine Prince I 的 Face the Threat 出征走共用的 Warrens 目标房部署与胜负交接。按 Warrens 规则书第 3 页，Prince 与 Wilbur 从板块对应姿态部署，共 3 张怪物先攻。
- 按房卡正面 p10 与板块背面 p5，英雄经移动或位移每次进入 E、F 区时获得一堆腐蚀 1／3t。共用英雄区域进入入口，保留普通房间和最暗地牢已接的效果。测试覆盖同次移动经过两个橙星及玩家选择位移落点后的结算。
- Warrens 数据与引擎、共享移动和位移及最暗传送点定向回归 34 个文件、225 项通过。类型检查、lint、生产构建通过，构建仍有大分块警告。
- 下一批接正式威胁抽取、I 幕回村结算和升幕。抽取牌池仍沿用原版本。

| 内容             | 主干状态                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| I 级任务         | `p001`–`p005` 已进入新建 Standard／Radiant 战役的首趟和村庄任务池。                                                                               |
| 普通怪物         | 村庄出征目录提供五种 I 级当地怪物的已核准战斗数据与混合牌堆。旧沙盒仍走通用牌堆。                                                                 |
| 房间与奇物       | 9 张普通房及对应板块已有运行时，12 面板块的发布几何均已核准。16 张当地奇物已录入逐行效果，出征来源会与 8 张通用奇物组牌，仍需用正式战役验证结算。 |
| Boss             | 三位 I 级 Boss 已接正式威胁和 10–12 号专属房，Vvulf 的 I 幕连续命令日志已验收。                                                                   |
| 高等级与 Stygian | II／III 级 10 张任务已发布，仍各有待确认项。Stygian 01–09 已录入效果和同号替换关系，普通房运行时尚未接入这组替换卡。                              |

### 开发顺序

1. **I 级内容准入。** 优先核对 Pork Chop（`p001`）的巢穴分布标记（Q-WARRENS-01），Explore the Sewers（`p002`）作为备选（Q-WARRENS-02）。并行复核五张 I 级当地怪物的技能、抗性、免疫和副本数量。以官方规则书和项目裁定确认牌堆组成，以 PDF 图像定位卡面信息，逐项区分已核准语义与仍有歧义的字段。验收要求是正式路线可抽到通用与当地同级怪物，房间、部署和实际可抽到的奇物均有可执行规则。 [内容语义规范](content-icon-semantic-workflow.md) · [核心规则规格 E1](../spec/core-rules-spec-v0.3.md)
2. **第一条正式出征。** 接通村庄地点任务抽选和出征，验证探索、选板部署、当地怪物战斗、奇物结算、任务目标、回村与存档重放。测试关闭 Warrens 时不出现当地任务，并验证混合地点只使用当前地点的房间、怪物和奇物来源。随后按已核准范围补齐其余 I 级任务，验证 `p003`–`p005` 的特殊目标与旁置房间。阶段收尾加一条 Playwright 固定种子路线，覆盖村庄出发至回村与重载。
3. **I 级 Boss 和升幕。** 先接通 Swine Prince／Wilbur 与 The Flesh 已有脚本，再实现 Brigand Vvulf。逐个验收威胁效果的触发时机、Boss 房部署、战斗与清场、胜负结算和下一幕状态。对照官方规则复核 Flesh 对首只怪物抽取的影响，以及脚本中仍待接入的召唤行为。涉及选择时通过 `PendingChoice` 留在命令日志内。
4. **II／III 级与 Stygian。** 依次补齐高阶任务、怪物与三位 Boss 的各等级数据和运行时。Stygian 的接线可在普通房闭环后并行推进，按 R-274 逐房验收已核准卡的同号替换、部署、效果与回放。集成验收覆盖混合地点、升幕、最暗地牢入口和旧档，按阶段选 1–3 条 Playwright 关键路径冒烟。 [项目裁定 R-274](../rulings.md)

本轮已跑 Warrens 数据、引擎及共享奇物目录的定向 Vitest，共 22 个文件、90 项通过。测试确认当前基线，正式网页战役仍待端到端验证。

## 早期接线记录

Warrens 内容目录与出征来源接线已合入 `origin/main`（`304cc798`）。后续在主干上分步开发。首个里程碑是从网页完成 I 级普通出征并回村，保存后能按命令日志重放。

### 2026-12-06 进度

- `c1a9968d` 将已发布的房间、板块、奇物、怪物与冲压板目录接入网页战役来源，按内容包选择过滤。
- `a633da7e` 接通奇物牌堆组装和状态校验。目录由 8 张通用牌和 16 张当地牌组成。错误地点、重复牌和未启用的内容包均不能通过校验。现有出征入口仍关闭 Warrens 正式任务。
- 2026-12-06 已通过 6 个文件、30 项定向测试，含 Cove 奇物结算及战役回放。类型检查、lint 和生产构建通过。
- 任务 p004、p005、p006 和 p013 的旁置房间已改用规范房间号。出征来源加载时会校验旁置目标属于普通房、板块和房间的编号及 Boss 分类一致，以及 Stygian 替换目标是同号普通房。 [房间 ID 规范](../id-naming-rules.md#6-交叉引用与存档)
- 房间引用批次已通过 17 个文件、57 项定向测试，含目录完整性和 Cove 战役回放。类型检查、lint 和生产构建通过。
- 五张 I 级任务会在加载时校验出征定义与发布卡的房间分布。正式入口根据发布卡的待确认状态报告拒绝原因。五张卡均仍有待确认项。本批通过 18 个文件、67 项定向测试，含首趟出征入口和 Cove 战役回放。
- 首条出征优先复核 `quest:warrens:p001`，以 `quest:warrens:p002` 为备选。这两张卡的特殊规则行均为空。p001 的巢穴分布标记待复核（Q-WARRENS-01），p002 的黑暗房分布标记待复核（Q-WARRENS-02）。 [p001 分布](../../packages/data/normalized/extension/warrens/quest_cards.json) · [p002 分布](../../packages/data/normalized/extension/warrens/quest_cards.json)

| 内容           | 当前状态                                                                  |
| -------------- | ------------------------------------------------------------------------- |
| I 级普通怪物   | 5 张战斗卡的验证均未完成                                                  |
| 普通房间与板块 | 9 面普通板块已录入几何。普通房间效果尚未接入运行时，普通板块仍未开放部署  |
| 奇物           | 16 张均有待确认行，共 52 行。牌堆目录已可校验，卡牌效果沿用各卡的核准状态 |
