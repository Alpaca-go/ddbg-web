# Weald 规则规格书 v0.1

状态：官方规则书四页已逐页渲染核对；Q-186 主体已核准（R-230–R-274 等），本稿已复核（Kyries 2026-11-22）。Weald 地点已开放，II／III 任务与 Boss 已接线；按 Kyries 2026-11-19 口径，Boss 胜负属玩家决策，自然全胜不作流程门槛。文中按批次记录的历史运行状态可能已过时，最新进度以 [开发计划](../plans/weald-development-plan.md) 与 [P1 盘点](../reviews/weald-p1-open-items-2026-11-19.md) 为准。
来源仅为当前印刷 `DD_EN_WEALD_RULES.pdf`（页码 W1–W4）、核心规则书和本项目裁定。遵守 R-001、R-048；不使用 FAQ。

## W-01：组件（W1–W2）

- 4 张英雄属性卡、42 张英雄技能卡、4 张 PvP 卡。英雄已沿用 R-106 接入，本次不重做。
- 16 张奇物卡；9 张普通房间卡与 3 张 Boss 房间卡；9 张 Stygian 房间卡。
- 61 张怪物与 Boss 相关卡：印刷文件为 medium 25、large 15、Boss abilities 21。
- 15 张任务卡；6 张双面房间板块；3 个 Necrotic Fungus 标记、2 个英雄姿态标记。
- 模型清单见 W2，不将模型数量视为卡牌副本数量。
- **2026-11-22 组件 PDF 复核**：`DD_WEALD_TILES_FRONT/BACK.pdf` 各 6 页，即 6 张双面房间板块；`monsters_medium` 25＋`monster_large` 15＋`Boss_Abilities` 21＝61 张怪物与 Boss 卡。

## W-02：战役与牌堆（W3，How to Use 1–5）

1. 战役开始选择地点；英雄不受地点选择限制。当前产品保留核心固定启用的既有约定。
2. 按等级混洗所有启用地点的 Boss 卡，构成 Boss 牌堆。
   - **运行入口（截至 #798）**：显式 `establishImminentThreat { locationBosses: true }` 使用 I 级核心＋Weald 完整 7 张描述池；地点来源与 Pounder 两段威胁／Boss 战斗另有版本标记。新页面的核心＋Weald、非 Stygian 入口显式追加 shriekerBossBattles:true，开放已核准 Hag I／Pounder I／Shrieker I；II／III 走 `tasks-v1`／`wealdHigherBosses` 等显式版本，三 Boss I–III 与 Stygian 已接线。旧无标记命令仍保留旧停点，旧命令和旧日志不自动启用新能力。按 Kyries 2026-11-19 口径，Boss 胜负属玩家决策，自然全胜不作流程门槛；流程验收以公开命令无拒绝、阶段推进与存档回放为准。
3. 选择任务时，从启用地点的对应等级任务牌堆抽两张；可同地点两张，或两个地点各一张。
   - **运行时已接线（步骤 5 第十一／十五批，状态更新至 #798）**：已选 Weald 包时，正式首趟与村庄共用遗迹／Weald I 级任务堆（p001–p005），可同地抽 2 或两地各 1，不混洗；II／III 使用 `tasks-v1` 十卡，不再是空堆。首趟抽法与选中任务记录到存档起点，未选卡永久弃置。未选 Weald 包时首趟保留历史显式任务入口；Warrens／Cove 等地任务堆未建。普通房间通过独立核准选择器部署，`usable=false` 是保留审阅标记，不是未实现；连续流程已由受控夹具／公开命令覆盖升幕与存档回放，自然全胜不作门槛。具体清单见[开发计划的 I 级收尾核对](../plans/weald-development-plan.md#i-级收尾核对2026-11-15)。
4. 每次出征时，混洗目标地点同等级怪物和通用同等级怪物。不能把其他地点怪物混入。
5. 每次出征时，混洗 Weald 专属奇物和通用奇物。不能直接加入全部核心奇物。
6. 使用目标地点自己的房间牌堆与房间板块。

数据提取结果不构成牌堆资格核准；普通怪物、大型参考卡、Boss、召唤物须分别核对。

## W-03：零容量区域（W3，Note）

Heroes / Monsters 可穿过 capacity 0 的区域，但不能在那里结束其回合。
不能将零容量区域当成不可通行墙；也不能擅自改成“不能结束单次移动”。（后两句为项目解释，非 PDF 原文。）
区域容量、邻接、墙与高低地依板块几何核对后登记，不按图片坐标自动猜测。

## W-04：Necrotic Fungus（W3）

- 在房间中印有真菌放置符号的区域放置 Necrotic Fungus。
- 场上只要仍有真菌，英雄就不能被治疗；不限同区域。
- 英雄须以造成至少 1 点伤害的技能命中真菌才能摧毁它。
- 真菌是合法技能目标：Dodge 0、Life 1、无抗性、无免疫。
- 不把真菌自动归类为怪物，不擅自授予怪物触发器或先攻。（项目解释，非 PDF 原文。）

## W-05：Boss 部署与清场（W3–W4）

| Boss | 初始姿态 | 附属单位初始姿态 | 怪物/英雄先攻卡数 | 击败后移除 |
| --- | --- | --- | --- | --- |
| Shrieker（W3） | Aggressive | Nest：Ranged | 3 / 4 | Nest |
| Brigand Pounder（W4） | Aggressive | 本段不指定 | 1 / 4 | 所有 Brigands |
| Hag（W4） | Aggressive | Cauldron：Ranged | 3 / 4 | Cauldron |

三者均先找到对应 Boss 房间卡与板块，模型放置于印刷指定区域。空锅在其回合不执行动作。

R-255（Hag I 生命周期补充）：入锅英雄离开板块放到锅卡上，不保留姿态／先攻且不可操作、不可被技能选中；后方英雄前移。每次 Hag 空锅回合先 Into the Pot 再同回合第二招。Full 打翻或 Hag 清场时，英雄释放到邻接合法区域并进入 Aggressive，其余英雄后移。状态原语与正式技能／战役接线的进度分别记录，不能由裁定通过推定正式可玩。

R-256：锅内英雄因心脏病直接死亡时移走英雄，不放邻接区域；锅翻 Empty 并清伤。只补该死亡路径，不改变 R-255 其它释放；Boil 专用结算已接；按 Kyries 2026-11-19 口径，自然全胜不作流程门槛。
Boss 技能、威胁能力、附属单位规则以对应卡面单独转录核对，不从本表推断。

Hag I 已按 W4 修正空锅 Ranged，并要求显式怪物部署区域，缺映射拒绝。[Hag I 审阅](../reviews/weald-hag-i-review-2026-11-14.md) 的卡面与 10 号板块经 R-254 更正后核准：Hag Speed 2／Dodge 1，Empty／Full Speed 0，Empty 胸甲为内置 Protection（R-019），B–F 仅角点，10 号全部区域为普通地形。独立 `hag_i.json`、完整技能、入锅／释放／锅内死亡、正式部署及胜负交接已接；seed6 的单任务自然胜利／回村与页面路径已有验证，Hag 的两普通任务→p019→回村→升 II 已在 Radiant seed13 自动验收（#785）。[Pounder I 审阅](../reviews/weald-pounder-i-review-2026-11-15.md)按 R-258／R-259 接入两段威胁、增援、炮击、清场与正式交接；seed17 的自然结果为败局，胜利／回村的受控夹具不作为自然胜利。Shrieker I 按 R-261／R-262 接入三行动、Nest 禁入／清场、飞行治疗、两段补给威胁、正式出征与胜负交接。三者均未使普通目录 `usable` 自动变更；Shrieker 独立内容 schema v2 的 combatReady 为 true，正式准入由显式版本校验。

## Q-186：地点卡面与几何（已核准）

Q-186 主体已由 Kyries 核准：卡面字段、12 面板块几何与真菌位置、任务／奇物／房间／Boss 印刷效果、九张 Stygian 房间效果（R-230、R-232–R-239、R-240 以降至 R-274 等；R-273 跨地点威胁边界与 R-274 Stygian 可玩性见核心 §17）。导入、解析停点与逐项审阅记录见 [导入记录](../archive/weald-location-intake-2026-11-11.md)。

保留边界三项——全局图标词典、I 级原目录验证标记、PvP 范围——已由 [P1 盘点](../reviews/weald-p1-open-items-2026-11-19.md) 确认为“保留边界”，不再作为待审问题。其中 `usable=false`／`runtimeReady=false` 是审阅标记，不是未实现：Weald 房间通过独立核准选择器部署，该口径保持到规格书整稿复核。

### 2026-11-15 开发优先级调整

Kyries 要求先后置人工实机测试，优先完善 Weald 内容。Hag／Pounder 的真实养成与自然胜利缺口仍保留，但不再阻断 Shrieker 数据和机制开发。Shrieker I 已形成[卡面与 11 号板块审阅稿](../reviews/weald-shrieker-i-review-2026-11-15.md)；原未决三组细节已由 R-262 结案，I 级运行时与页面已接；高等级仍按原计划核实。此项仅调整开发顺序，不新增规则裁定，也不取消自动质量检查。

### R-262：Shrieker I 自身能力与盗取顺序

- Call the Murder 在 Nest 在场时用飞行替代 Self Push 2：Acc 掷骰之后、伤害和目标效果之前直达 Nest 实际所在区，不改姿态，不受路径／墙／距离／容量限制；同时治疗 Shrieker 2，未命中或已在巢区也执行。Nest 被摧毁后恢复印刷 Self Push 2。
- 本体每轮三行动，三张怪物先攻只供本体，Nest 无主动回合；轮初重置配额。
- Where Did It Go? I 对成功获得的每枚普通补给分别“加入→玩家弃一枚”，满池先沿用既有处理。Murder of Magpies I 在全部 supply dice 及 Wild 自选完成后从 reserve 只弃一枚，随后继续补给准备。
- 玩家决定均通过 PendingChoice；队列、原待选与 RNG 在严格日志恢复后保持一致。Boss 开战翻能力面后两段威胁停用。II／III 的治疗数值核准见 R-262，其余高等级字段不从 I 级推算。

## W-06：高等级与 Stygian 引用

- **II／III Boss**：Hag 依 R-267；Pounder／Shrieker 依 R-268／R-270；本表只列 W3–W4 的通用部署，不从 I 级推算高等级属性、技能或威胁。
- **Stygian**：房间替换与 Boss +1 Crit 依 R-036；核心＋Weald 正式出征入口依 R-272；可玩性政策依 R-274（没有未确认部分的 Stygian 房间应可玩）。Weald 专属规则不并入核心默认。
