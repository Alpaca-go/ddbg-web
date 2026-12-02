# Weald 任务分布与普通房卡审阅出处（2026-12-02）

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
