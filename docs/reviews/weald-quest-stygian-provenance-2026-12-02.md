# Weald 任务卡与 Stygian 房卡审阅出处（2026-12-02）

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
