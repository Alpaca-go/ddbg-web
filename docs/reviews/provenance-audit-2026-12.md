# 内容溯源与语义解耦核对汇总（2026-12）

由 2026-12-01 至 2026-12-03 的 8 份 Core / Weald / Web 溯源核对记录归并而成。

---

<!-- 来源：docs/reviews/core-room-tile-provenance-2026-12-01.md -->

## 核心房间板块来源与裁定映射（2026-12-01）

2026-12-01 核心房间与板块批次从 `room_tile_geometry.json` 移除了卡级 `ruling`、`deployment.ruling`、
`effectSource.ruling` 与 `approval` 字段。几何、邻接、容量、高低地、部署位置、区域效果语义与
`usable` / `printReview` / `runtimeReady` 判定保持不变。此表保留被移除字段的裁定与审阅来源，
供按面复核；裁定正文见 [docs/rulings.md](../rulings.md) 与[遗迹房间板块审阅稿](ruins-room-tile-review-2026-10-10.md)。

| 板块                 | 名称                   | 印刷面                               | 原裁定        | 原批准记录                      | 区域效果                         |
| -------------------- | ---------------------- | ------------------------------------ | ------------- | ------------------------------- | -------------------------------- |
| room_tile:ruins:01   | Ritual Chamber         | DD_COREBOX_TILES_FRONT.pdf p1 front  | R-054 / R-055 | —                               | —                                |
| room_tile:ruins:02   | Torture Chamber        | DD_COREBOX_TILES_BACK.pdf p2 back    | R-048         | Kyries/Grok 2026-10-12 VQ-01–05 | unholyAura                       |
| room_tile:ruins:03   | Healing Fountain       | DD_COREBOX_TILES_FRONT.pdf p2 front  | R-065         | Kyries/Grok 2026-10-13          | healingWaters                    |
| room_tile:ruins:04   | Spiked Pit             | DD_COREBOX_TILES_BACK.pdf p3 back    | R-066         | Kyries/Grok 2026-10-13          | circleOfPower、spikedPit         |
| room_tile:ruins:05   | Beacon of Light        | DD_COREBOX_TILES_FRONT.pdf p3 front  | R-065         | Kyries/Grok 2026-10-13          | stressfulDarkness、beaconOfLight |
| room_tile:ruins:06   | Treasure Chamber       | DD_COREBOX_TILES_BACK.pdf p4 back    | R-065         | Kyries/Grok 2026-10-13          | lootTheChest、hideAndHeal        |
| room_tile:ruins:07   | Tomb of Ancestor       | DD_COREBOX_TILES_FRONT.pdf p4 front  | R-065         | Kyries/Grok 2026-10-13          | ancestorGlory                    |
| room_tile:ruins:08   | Invocation Chamber     | DD_COREBOX_TILES_BACK.pdf p5 back    | R-065         | Kyries/Grok 2026-10-13          | theInvokers、invokingAbyss       |
| room_tile:ruins:09   | Old Abbey              | DD_COREBOX_TILES_FRONT.pdf p5 front  | R-065         | Kyries/Grok 2026-10-13          | feelingThePresence               |
| room_tile:ruins:10   | Necromancer Room       | DD_COREBOX_TILES_BACK.pdf p6 back    | R-166         | —                               | —                                |
| room_tile:ruins:11   | Prophet Room           | DD_COREBOX_TILES_FRONT.pdf p6 front  | R-167         | —                               | —                                |
| room_tile:ruins:12   | Collector Room         | DD_COREBOX_TILES_BACK.pdf p7 back    | R-168         | —                               | —                                |
| room_tile:ruins:13   | Fanatic Room           | DD_COREBOX_TILES_FRONT.pdf p7 front  | R-169         | —                               | —                                |
| room_tile:darkest:01 | Pool of Rebirth        | DD_COREBOX_TILES_FRONT.pdf p9 front  | R-144 / R-145 | —                               | poolOfRebirth                    |
| room_tile:darkest:02 | Hall of Ascension      | DD_COREBOX_TILES_BACK.pdf p9 back    | R-153         | —                               | hallOfAscensionUpgrade           |
| room_tile:darkest:03 | Eldritch Vault         | DD_COREBOX_TILES_FRONT.pdf p10 front | R-156         | —                               | eldritchVaultTrinkets            |
| room_tile:darkest:04 | Toxic Chamber          | DD_COREBOX_TILES_BACK.pdf p10 back   | R-157         | —                               | toxicVapors                      |
| room_tile:darkest:05 | Eldritch Power Chamber | DD_COREBOX_TILES_FRONT.pdf p11 front | R-158         | —                               | eldritchPower                    |
| room_tile:darkest:06 | Teleporters            | DD_COREBOX_TILES_BACK.pdf p11 back   | R-159         | —                               | teleporters                      |
| room_tile:darkest:07 | Evil Eye               | DD_COREBOX_TILES_FRONT.pdf p12 front | R-160         | —                               | evilGaze、staringEyes            |
| room_tile:darkest:08 | Temple of the Chosen   | DD_COREBOX_TILES_BACK.pdf p12 back   | R-161         | —                               | riteOfTheChosen                  |
| room_tile:darkest:09 | Templars Room          | DD_COREBOX_TILES_FRONT.pdf p13 front | R-162         | —                               | spikes                           |
| room_tile:darkest:10 | Shuffling Horror Room  | DD_COREBOX_TILES_BACK.pdf p13 back   | R-163         | —                               | —                                |
| room_tile:darkest:11 | Mammoth Cyst Room      | DD_COREBOX_TILES_FRONT.pdf p14 front | R-164         | —                               | —                                |
| room_tile:darkest:12 | Ancestor Room          | DD_COREBOX_TILES_BACK.pdf p14 back   | R-165         | —                               | —                                |

---

<!-- 来源：docs/reviews/core-boss-stop-provenance-2026-12-03.md -->

## 核心 Boss 房间停点、出征与部署说明出处

2026-12-03 · Phase D6

| 范围                                                     | 旧文案出处                                                          | 现行状态                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Ruins 目标房绑定、Prophet、Collector、Fanatic I–III 部署 | 核心规格 §14.1、R-030、R-048、R-136、R-167–169、R-173、R-175、R-178 | 已确定专属房间和出征 Boss，提示下一条部署命令。部署后提示开始战斗。                                                                    |
| Darkest 中段 Boss 绑房与历史部署                         | R-036、R-048、R-039–041                                             | 专属房间牌保留。历史部署记录说明已记录的 Boss、支持单位及下一步命令。                                                                  |
| Shuffling Horror、Templars、Mammoth Cyst 真实部署        | R-034、R-162–164、R-180、R-182、R-184、R-193、R-195                 | 遭遇计划记录各 Boss 的部署入口与现有能力。部署后的活动房显示英雄和怪物的位置及开战提示。                                               |
| Face the Threat 出征计划                                 | 核心规格 §14.1、R-011、R-030、R-035、R-046、R-121、R-261、R-262     | 计划记录 Boss 脚本、战斗卡及出征状态。放置边缘房后，布局说明指出下一步进入目标房部署；既有布局判别值 `edgeRoomsR30` 仍用于命令与存档。 |
| Ancestor 形态部署                                        | R-165、R-186                                                        | 事件报告使用的板块、部署区域和首形态开战或续战状态。                                                                                   |

活动房停点同时进入房间状态和事件，Web 的普通与桌面勘察面板显示当前停点。Darkest 遭遇计划和历史部署也分别写入快照，部署进入战斗后还会把历史部署说明带到活动房停点。Face the Threat 布局说明随计划写入快照；部署、战斗结算和升幕读取脚本、战斗卡或布局判别值。Ancestor 部署文案只进入事件。

旧档按回放所得的房卡、等级或任务重建历史文案，再比较完整活动房、遭遇计划、历史部署或出征计划。Face the Threat 兼容确实省略布局说明的旧记录，也沿原有入口处理威胁确立前的占位计划。裁定编号仅保留在兼容器的历史记录模板和回放夹具中。

集中验收清单

- 严格回放核对旧遗迹活动房、最暗绑房及真实部署、出征说明和省略说明的旧档，以及旧占位计划与可信旧目录回退。篡改房板、Boss 身份和计划出处应拒绝。
- 核对最暗旧占位部署在准备和进战两处的快照，以及各 Boss 的部署、先攻洗牌和继续游玩。
- 运行 typecheck、lint、build 和全量 Vitest。全量 Vitest 串行运行一套，保留既有跳过理由。阶段收尾按开发计划做关键路径冒烟。

---

<!-- 来源：docs/reviews/hamlet-dungeon-web-provenance-2026-12-03.md -->

## 村庄、地牢与 Web 运行时文案出处

2026-12-03 · Phase D6

| 范围                       | 裁定与规则                                                                                                | 本批迁移                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 回村、村庄行动、驿站与出征 | R-025–033、R-034、R-035、R-037–043、R-074、R-078、R-086、R-093、R-099、R-125、R-191–192                   | 提示消耗、结算状态和下一步。涉及回放的普通任务、幕末 Boss、最暗抽签、村庄服务和替补待选保留历史模板。                            |
| 探索、补给、休息与目标房   | R-002、R-010、R-012–017、R-036、R-045–048、R-068–069、R-085–087、R-113、R-138、R-142、R-197、R-205、R-216 | 待选描述实际动作及费用，活动房和部署停点描述需要的前置条件和可用动作。                                                           |
| 普通遭遇、Curio 与任务例外 | R-021、R-026–027、R-048、R-081、R-122、R-244–247、R-253、R-264–265、R-270–271                             | 保留池守恒、不可用字段和任务特例的具体原因。兼容最暗占位部署、特殊怪物部署、Curio 拒绝和待选，以及保存于战斗中断状态的疾病事件。 |
| Web 探索、战斗、出征和终局 | R-009、R-020、R-025、R-031–033、R-041、R-044、R-048、R-068、R-113、R-122、R-165、R-186、R-230、R-246      | 界面直接显示动作、条件和胜负状态。卡面、命令和数据判别值继续沿用现有来源与格式。                                                 |

历史模板以回放所得的待选 ID、已知字段路径和文案为入口。转换逐项比对完整的待选、活动房、部署、Curio 或事件记录，再走存档的最终严格回放比较。命令、选项 ID、牌序、规则数值和随机游标均沿用原逻辑。旧 Fundraiser、游商、Weald 房卡目录及 Boss 文案的兼容路径继续保留。

本批范围包含共享村庄、地牢及相关命令入口，核心最暗地牢和 Weald 任务专属入口，以及 Web 源文件中的直接显示文案。通用战斗模块中经事件间接传到界面的其他文案留作集中验收时的复核项。Cove／Warrens 继续走各自分支。现有待确认的规则原样保留。

已解析 99 个修改的 TypeScript 文件。比对 87 个文案修改文件的语法结构，确认文案以外的语法结构一致。交叉核对三种历史文案及一项篡改拒绝，补丁空白检查通过。

集中验收清单

- 检查普通与 Boss 出征、村庄服务和替补、补给与陷阱、最暗抽签及挖掘、Weald 任务遭遇、Curio 和终局界面。
- 核对旧待选、房卡、怪物部署、Curio 及战斗暂停事件回放和篡改拒绝，覆盖与先前兼容路径组合。核对命令日志、场景结果和随机游标。
- 执行 typecheck、lint、build 和全量 Vitest。全量 Vitest 串行运行一套，保留已有跳过理由。按阶段约定跑 1–3 条关键路径冒烟。

### 2026-12-03 集中验收

- 共享战斗、公共饰品窗口和相邻 Boss／地图入口已移除玩家文案里的裁定编号。旧 Balanced、挤占、回合末 Small 和饰品反应待选，以及战斗中断事件和 Curio 停点，按回放重建历史文案并比较完整记录。动作、费用、目标条件及随机游标沿用原逻辑。主要出处为 R-018、R-020–021、R-024、R-026–029、R-048、R-060、R-067、R-121、R-130。
- 使用 Node 24.21.0 与 pnpm 12.9.1。typecheck、lint、生产 build 通过，构建仍提示大产物块。Playwright 串行冒烟 3 条通过，覆盖 Evil Eye、Temple of the Chosen、Weald Stygian 出征。
- 全量 Vitest 仅启动一套，单 worker 运行。644 文件中 640 通过、1 跳过、3 失败，5393 项通过、11 项沿用原跳过、6 项失败。失败集中于 Weald 四条种子扫描快照、游商牌堆不足断言和 Boss 框架测试夹具。已将四份更新后的快照与全量日志的实际值逐条比对，停点分组和计数一致。游商断言改为检查牌堆和弃牌不足，保留原子拒绝检查；Boss 框架夹具明确任务卡负责布置 Boss 位。
- 修正后只复跑原先失败的 3 个文件，14 项全部通过。另有 7 个定向回放文件 90 项通过、5 项保留跳过。最终版的 3 条 Playwright 用例再次通过，补丁空白检查通过。
- 后续复核核心英雄、核心专属房间和 Weald 房间／怪物入口中仍可透出的独立文案，保留已有待确认规则。现有 Cove、Warrens 分支不在本轮范围。

### 专属入口收尾

- **核心英雄**：技能拒绝继续说明射程、目标、抗性、伤口或压力为何无法结算。死者饰品接收说明及共享牌归还事件按实际动作呈现。出处见核心规则书第 19–21 页及 R-005、R-017、R-024、R-026、R-031、R-048、R-091。
- **核心专属房间**：Evil Eye、Old Abbey、Invoking Abyss、Pool of Rebirth、Temple of the Chosen、升华大厅和区域伤害／治疗改用效果及停点文案。出处见 R-036、R-065、R-067、R-069、R-071–073、R-146–151、R-154–161、R-170–171、R-227、R-229。传送的既有解释见 Q-145。
- **Weald 房间与怪物**：召唤提示显示挤占、可用区域和先攻处理。房间事件直接描述怪癖、状态或道具。出处见 R-031、R-034、R-048、R-060、R-230、R-232、R-234–239、R-245、R-260 与 R-263。
- 旧档由回放重建英雄死亡饰品、重生池、Invokers 与 Weald 召唤待选，以及战斗中断事件。Evil Eye 的两种压力值和普通／Stygian 重生池分别恢复其历史文案。转换仍逐条比对完整记录。已扫描核心、Weald 引擎和 Web 的玩家文案，Boss 脚本出处元数据与历史兼容模板留作追溯。
- 定向 Vitest 首轮覆盖 34 文件，336 项通过、5 项保留跳过，17 项旧拒绝文本断言失败。更新断言后，英雄技能文件 76 项通过；新增专属房间旧档用例再次通过。typecheck、lint、生产 build 通过。Evil Eye、Temple of the Chosen、Weald Poisonous Roots 三条 Playwright 冒烟通过。此次沿用前批单套串行全量记录。

---

<!-- 来源：docs/reviews/weald-monster-provenance-2026-12-02.md -->

## Weald 怪物战斗与任务例外审阅出处（2026-12-02）

| 内容                 | 印刷与实体                                                            | 历史出处                                                                           |
| -------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| I 级普通怪物战斗属性 | 中型正面 p001、p006、p009、p012，大型正面 p001                        | R-232。五份 `rules.wealdProfile` 的属性核对。                                      |
| I 级普通怪物技能     | 同一批五张战斗卡的十三招                                              | R-230。旧 `rules.wealdAttack.ruling` 统一使用该值。四目标后续更正见 R-275。        |
| II／III 级普通怪物   | Giant II 大型正面 p003 与中型参考 p017、Virago III 中型正面 p018／019 | R-263。核准表和发布目录原有同一顶层引用。                                          |
| Crone II             | `monster_medium:weald:p015`，中型正面 p015–016                        | R-244、R-247、R-253。只用于 Circle of Witches 的任务例外，保留独立的战斗就绪状态。 |

Crone 三招的核准参数由逐招定义提供。Embrace the Dark 逐目标施压，整次技能的光照效果只结算一次。适用范围与已审印刷位置见既有怪物迁移记录。 [开发计划](../plans/weald-development-plan.md) · [项目裁定](../rulings.md)

战斗目录只在整张旧怪物记录与重放的历史形状一致时转换。兼容入口同时覆盖出征战斗目录、活动战斗及已存在的嵌套战斗检查点。Ectoplasm 的旧三目标版本仍由历史命令范围确定。

---

<!-- 来源：docs/reviews/weald-quest-stygian-provenance-2026-12-02.md -->

## Weald 任务卡与 Stygian 房卡审阅出处（2026-12-02）

I 级任务卡的 `rulesVerified` 表示印刷、任务规则及底栏分布已核准。II／III 级另用 `supplementalReview` 记录专项核准的类别，用 `runtimeReady` 表达运行时就绪。下表保留移出的逐卡出处，供后续按印刷页查核。

| 任务 ID            | 印刷正面页 | 原任务卡 `verifiedRules`          | 旧构建映射附注                                              |
| ------------------ | ---------- | --------------------------------- | ----------------------------------------------------------- |
| `quest:weald:p001` | 1          | R-246、R-240、R-243、R-038、R-252 |                                                             |
| `quest:weald:p002` | 2          | R-244、R-247、R-240               |                                                             |
| `quest:weald:p003` | 3          | R-245、R-240、R-249               |                                                             |
| `quest:weald:p004` | 4          | R-241、R-248、R-249               |                                                             |
| `quest:weald:p005` | 5          | R-242、R-249                      |                                                             |
| `quest:weald:p006` | 6          | R-264、R-265                      |                                                             |
| `quest:weald:p007` | 7          | R-264                             |                                                             |
| `quest:weald:p008` | 8          | R-264、R-265                      |                                                             |
| `quest:weald:p009` | 9          | R-264、R-265                      |                                                             |
| `quest:weald:p010` | 10         | R-264、R-266                      | 旧构建映射另列 R-265，发布及 schema 以 R-266 核准补给溢出。 |
| `quest:weald:p011` | 11         | R-264                             |                                                             |
| `quest:weald:p012` | 12         | R-264、R-265                      |                                                             |
| `quest:weald:p013` | 13         | R-264、R-265                      |                                                             |
| `quest:weald:p014` | 14         | R-264、R-265                      | 两份独立腐蚀堆的统一口径见 R-269。                          |
| `quest:weald:p015` | 15         | R-264                             |                                                             |

I 级任务底栏核验沿用 R-240 和 R-249。灰色角标用于数量后缀，重叠图样按对应卡面位置核对当行的代币类型。任务分布的 `source` 随快照记录，留待分布批次精确转换。 [项目裁定](../rulings.md)

`stygian_room:weald:01` 至 `stygian_room:weald:09` 原有 `pendingReview` 均为空。替换关系按房间编号与印刷身份校验，已接线的六张房卡以结构化 `reviewedEffect` 和 `runtimeReady: true` 表达。替换流程沿用 R-036，p008 普通版一项与 Stygian 版两项 2t 的核对结论见既有审阅。 [Weald Stygian 升幕抽威胁核查](weald-stygian-act-threat-review-2026-11-17.md)

任务卡审阅状态和 Stygian 待审列表均未写入战役快照。正式任务读取印刷目录的名称、级别和休息点，Stygian 运行时按普通房间 ID 查对应替换卡。

---

<!-- 来源：docs/reviews/weald-room-quest-distribution-provenance-2026-12-02.md -->

## Weald 任务分布与普通房卡审阅出处（2026-12-02）

任务分布来源按正面文件和页码定位。下表保留 `ca6cf22a` 的旧 `source` 值，覆盖 I 级独立分布目录和 II／III 级出征定义。旧档以任务 ID 和完整来源逐项匹配，随机展开后的计数仍须与日志回放一致。

| 任务 ID            | 旧来源                                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `quest:weald:p001` | DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p1; R-240–R-246; d3a3e38ee9→objective, 6f701b5f5f empty, af3ce426ec dark, 67dc216fc3 curio, e7b30e2005 trap; Kyries 2026-11-13 |
| `quest:weald:p002` | DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p2; R-240–R-247; adcdfc394a 重叠→dark; a2e7 角标; Kyries 2026-11-13                                                            |
| `quest:weald:p003` | DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p3; R-240–R-245; 1154a8a4d4→lair（R-249，不与核心 5281dfacce 合并）; Kyries 2026-11-13                                         |
| `quest:weald:p004` | DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p4; R-240–R-241、R-248; 1154a8a4d4→lair; 无 objective 代币; Kyries 2026-11-13                                                  |
| `quest:weald:p005` | DD_EN_WEALD_CARDS_70_120_quests_FRONT.pdf p5; R-240–R-242; 509c4a958c 重叠→curio; 1154a8a4d4→lair; Kyries 2026-11-13                                                     |
| `quest:weald:p006` | Weald QUEST FRONT p6 / R-265                                                                                                                                             |
| `quest:weald:p007` | Weald QUEST FRONT p7 / R-264                                                                                                                                             |
| `quest:weald:p008` | Weald QUEST FRONT p8 / R-265                                                                                                                                             |
| `quest:weald:p009` | Weald QUEST FRONT p9 / R-265                                                                                                                                             |
| `quest:weald:p010` | Weald QUEST FRONT p10 / R-264                                                                                                                                            |
| `quest:weald:p011` | Weald QUEST FRONT p11 / R-264                                                                                                                                            |
| `quest:weald:p012` | Weald QUEST FRONT p12 / R-265                                                                                                                                            |
| `quest:weald:p013` | Weald QUEST FRONT p13 / R-265                                                                                                                                            |
| `quest:weald:p014` | Weald QUEST FRONT p14 / R-265                                                                                                                                            |
| `quest:weald:p015` | Weald QUEST FRONT p15 / R-264                                                                                                                                            |

九张普通房卡原先各有空的 `pendingReview`。以下六张含效果审阅摘要，另三张的 `verifiedEffect` 为 `null`。表中六张的旧绑定均为 `confirmed`，旧卡面审阅记录的 `runtimeReady` 均为 `false`。现行战斗效果由板块和引擎规则提供。 [项目裁定](../rulings.md)

| 房间 ID         | 旧裁定 | 旧效果摘要                                         |
| --------------- | ------ | -------------------------------------------------- |
| `room:weald:01` | R-239  | Toxic Mushrooms: 攻击未命中时该区域英雄 1 腐蚀 2t  |
| `room:weald:02` | R-234  | Unprepared!: 战斗开始英雄减益 2t                   |
| `room:weald:04` | R-237  | Precious: 怪物在 D 结束回合使其他怪物增益 2t ×2    |
| `room:weald:05` | R-238  | Poisonous Roots: 英雄在 B/D/E/G 结束回合 2 腐蚀 2t |
| `room:weald:08` | R-234  | Abyssal Puff: 本房间真菌被摧毁时所有怪物增益 2t    |
| `room:weald:09` | R-238  | Ours! + Clearing（B 绿星绑定）                     |

严格回放只接纳九张均为完整旧形状的普通房卡目录。房卡顺序、身份、印刷数据、当前牌堆、弃牌和活动房间仍与回放逐项比较。三张 Boss 房卡的目录准入与审阅状态沿用既有登记。

---

<!-- 来源：docs/reviews/weald-tiles-boss-provenance-2026-12-02.md -->

## Weald 板块与 Boss 审阅出处（2026-12-02）

普通板块保留已核准的完整几何、部署与区域机制。旧 `pendingReview` 均为空，完备状态由 `geometryComplete` 校验。9 号板块 Ours! 作用范围沿用 R-234，适用于所有怪物。

| 板块 ID              | 原出处 |
| -------------------- | ------ |
| `room_tile:weald:01` | R-239  |
| `room_tile:weald:02` | R-237  |
| `room_tile:weald:03` | R-237  |
| `room_tile:weald:04` | R-237  |
| `room_tile:weald:05` | R-238  |
| `room_tile:weald:06` | R-238  |
| `room_tile:weald:07` | R-239  |
| `room_tile:weald:08` | R-238  |
| `room_tile:weald:09` | R-238  |

| Boss            | 一级目录及板块                | 二／三级目录                   |
| --------------- | ----------------------------- | ------------------------------ |
| Hag             | R-254，10 号板块 R-254        | R-267，入锅与释放 R-255／R-256 |
| Brigand Pounder | R-258／R-259，12 号板块 R-258 | R-268                          |
| Shrieker        | R-261／R-262，11 号板块 R-261 | R-270                          |

三张 Boss 房卡继续独立于普通房间池。旧房卡待审提示随批归档，专属部署由各 Boss 的核准目录和现行命令版本决定。Hag II／III 的 `lifecycleVerified` 表达经核准的锅生命周期。三组 Boss 的发布审阅字段及板块原文出处均不写入存档，战斗只记录规则投影。

### Boss 脚本元数据（2026-12-03）

Weald 各级 Boss 的专属威胁、入锅及召唤钩子在 `rulesRef` 中使用能力卡或附属单位的 canonical ID。原脚本备注和引用按以下位置查阅。

- Hag I 的补给压力与疗养院威胁见 W4、R11、R32 和规格书 §2.3。锅的开场与变形引用 R39、R-034 和 §14.5，Hag 与锅的先攻、行动和生命周期见 R-254 至 R-256。II／III 级入锅与威胁见 R-267。
- Pounder I 的地牢威胁和村庄炮击见 Weald W4、R-258、R-259 和 R33。II／III 级威胁及出征版本见 R-268。
- Shrieker I 的行动、Nest、飞行治疗及补给威胁见 Weald W3、R-261 和 R-262。高等级威胁沿用 R-268／R-270 的版本约定。

英雄属性构建的条件防御及逐卡防御核准分别见 R-106 和 R-215。 [项目裁定](../rulings.md)

---

<!-- 来源：docs/reviews/weald-boss-room-provenance-2026-12-03.md -->

## Weald Boss 房间与事件文案出处

2026-12-03 · Phase D6

| 范围                                | 旧文案出处                    | 现行文案说明                                                             |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| Hag I、II、III 专属房与部署         | Weald W4、R-254、R-267、R-268 | 专属房已绑定并等待部署，或 Hag 与 Empty 已部署并等待开战洗先攻。         |
| Shrieker I、II、III 专属房与部署    | Weald W3、R-261、R-262、R-268 | 专属房等待部署。部署后区分可开始战斗与 I 级技能及威胁数据未完成的停点。  |
| Pounder I、II、III 专属房与部署     | Weald W4、R-258、R-268        | 专属房等待部署，部署后等待开始战斗。                                     |
| Hag Into the Pot 拒绝               | R-254                         | 提示技能身份与核准记录不符，或缺少核准的 Full 运行卡面。                 |
| Matchman 炮击和 Bullseye Guillotine | R-023、R-258、R-259、R-268    | 提示炮击的固定目标和移动条件，以及进入远程姿态触发的增益与反击持续时间。 |

房间停点写入 `dungeon.roomCards.active.blockedReason`，同一条文案也随 `dungeonUpdated` 发出。载入旧档时按回放后的 canonical 房卡与新文案选定完整旧值，再比对整条活动房记录。旧活动房文案先转换，普通房卡目录继续走原有整表校验，因此两种历史形状可在同一个旧档中升级。技能拒绝和炮击、威胁事件只发送文案。

Hag 自然战役回放夹具增加三种情况，覆盖旧停点转换、旧文本改动以及房卡替换。集中验收时还要运行 Boss 部署及回合测试和严格存档回放，随后运行全量 Vitest。
