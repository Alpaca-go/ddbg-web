# Heroes 卡面复核与剩余事项

截至 2026-11-29，Kyries 已确认 54 面 Hero STAT 全部通过，技能卡沿用此前多轮人工核对结果。本清单对应提交 `d1f59be7`，列出待整理的审核入口和精确印刷校验。**目前没有需要 Kyries 补图或拍板的事项。** [Hero STAT 全量复核表](hero-stat-full-review-2026-11-29.md) · [开发计划](../plans/weald-development-plan.md) · [内容图标语义与效果录入流程](../plans/content-icon-semantic-workflow.md)

## 需要 Kyries 介入的条件

| 情况                                                 | 需要你提供什么                                                                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 本地原件或缓存缺少某一面，现有转录无法核对           | 对应印刷 PDF 的单页或完整正反面截图。保留卡名、等级、相关整栏和旁边的数字，便于确认位置与作用域。               |
| 核对原图后仍有两种解释，官方规则书和现有裁定无法定案 | 确认列出的那个图标语义或具体结算。届时会附上卡名、PDF 页、正背面、行段及候选解释，按 R-048 和项目裁定流程记录。 |

已经拍板的案例直接沿用现有裁定。比如 Mark for Death 与 Caltrops 的限定减益沿用 R-089／R-141，Antiquarian III 的位移与疾病免疫沿用已关闭的 Q-104 和 R-215。 [项目裁定](../rulings.md#r-048)

## 属性卡

1. **未登记图样的按位置审核入口已接入。** 在核准属性行的末尾填写可选 `attributeIcons`，例如 `[{ index: 5, key: "life" }]`。`index` 是该 PDF 面 `icons` 数组从 0 开始的位置，含装饰项的位置，核准时只能选实际属性图标。构建仍要核对印刷数字、移动栏和已有词典裁定。此处示例取自 Crusader I 的位置，现有图样已在词典中。 [属性校验入口](../../packages/data/src/core/heroes/hero-attribute-print.build.ts)
2. **已有逐卡批准的抗性与免疫凭据已按卡面位置整理。** 下表保留历史复核范围。免疫栏标题装饰已按位置和形状识别。各卡的完整抗性与免疫见全量复核表。

| 印刷来源                                             | 卡面和需复核的位置                                                                                                                                                                                                                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corebox Hero STAT BACK                               | 第 1 页 Crusader II 左栏眩晕、位移；第 3 页 Hellion II 左栏流血；第 17 页 Grave Robber II 左栏腐蚀；第 19 页 Occultist II 左栏减益。                                                                                                                                              |
| Corebox Hero STAT FRONT                              | 第 3 页 Hellion I、第 4 页 Hellion III、第 8 页 Highwayman III、第 9 页 Vestal I 的左栏流血；第 6 页 Bounty Hunter III、第 11 页 Jester I、第 19 页 Occultist I 的左栏减益；第 14 页 Plague Doctor III 的右栏腐蚀；第 18 页 Grave Robber III、第 20 页 Occultist III 的左栏腐蚀。 |
| The Darkest Heroes Hero STAT FRONT                   | 第 28 页 Leper I 左栏。原精确校验属于早期配置，运行规则采用 R-215 已更正的减益抗性。第 31 页 Antiquarian III 右栏位移免疫已批准，来源凭据仍记录在旧审批表。                                                                                                                       |
| Weald Hero STAT FRONT                                | 第 1 页 Houndmaster I、第 3 页 Shieldbreaker I 的左栏眩晕抗性。                                                                                                                                                                                                                   |
| Cove／The Darkest Heroes／Weald／Musketeer Hero STAT | 免疫栏标题分隔线按左右栏中线和纵向形状识别。R-104 至 R-107 已记录该装饰的处理。                                                                                                                                                                                                   |

属性表中的历史印刷凭据和当前核准值分别保留。例如 Leper I 采用 R-215 的减益，Antiquarian III 的当前抗性采用 R-215。 [核心高等级防御表](../../packages/data/src/core/heroes/hero-higher-defence.ts) · [核心 I 级防御表](../../packages/data/src/core/heroes/hero-stat.ts) · [R-215](../rulings.md#r-215)

## 技能卡

1. **逐卡图样核对已迁移。** 下表覆盖基线中的 37 张卡、74 处原固定印刷引用。38 处同义复用和 36 处逐卡重解释均已改用行、段和语义校验。下表均为 **The Darkest Heroes SKILLS FRONT** 的物理页，行、段从 0 开始，`stats` 表示统计栏。

| 英雄          | 技能和印刷页                                                              | 需核对的位置                                                                                                             |
| ------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Flagellant    | Punish 253–255、Rain of Sorrows 256–258、Reclaim 262–264                  | `stats` 的目标与伤害段。Reclaim 只核目标段。                                                                             |
| Leper         | Purge III 282、Revenge 283–285、Intimidate 292–294                        | Purge 的 `stats` 目标与伤害。Revenge 第 0 行目标效果、标记、减益。Intimidate 第 1 行防护与护卫。                         |
| Antiquarian   | Flashpowder 304–306、Fortifying Vapours 307–309                           | Flashpowder 第 0 行的眩晕与减益，III 级精确校验只剩减益。Fortifying Vapours 的 `stats` 英雄目标。                        |
| Shieldbreaker | Puncture 319–321、Impale 325–327、Captivate 331–333、Serpent Sway III 336 | Puncture 第 0 行位移、第 1 行护卫。Impale 的 `stats` 伤害。Captivate 的 `stats` 怪物目标。Serpent Sway 第 0 行英雄目标。 |
| Houndmaster   | Hound’s Harry 340–342、Target Whistle II–III 344–345                      | Hound’s Harry 的 `stats` 伤害。Target Whistle 第 0 行目标效果标记。                                                      |

2. **共享图样来源已迁移。** [共享来源表](../../packages/data/src/core/heroes/annotations/print-sources.ts)中的 16 条记录按源卡、段位和语义核对。
3. **限定减益与特殊技能已整理。** Rallying Flare、Skeet Shot 和 Suffer 的派生字段从核准规则或已核对的行段生成。Abomination 的双面印刷核对沿用已有结构化规则。

| 印刷来源                                     | 卡面和需复核的位置                                                                                                                | 已有依据                                                                                                                    |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Corebox SKILLS FRONT                         | 第 46、48 页 Mark for Death I／III 与第 61、63 页 Caltrops I／III 的第 0 行目标减益。Mark for Death 的自身增益另在第 1 行。       | [R-089](../rulings.md#r-089) · [R-141](../rulings.md#r-141)                                                                 |
| Corebox SKILLS FRONT、Musketeer SKILLS FRONT | Rallying Flare I–III 第 166–168 页、Skeet Shot I–III 第 19–21 页的敌友混合目标与减益行。Musketeer 的物理页与目录页 376–378 分开。 | [混合目标与状态编译](../../packages/data/src/core/heroes/hero-special.build.ts)                                             |
| The Darkest Heroes SKILLS FRONT              | Redeem I–III 第 265–267 页的自身减益和双方治疗，Suffer I–III 第 271–273 页的状态转移与自身状态。                                  | [R-208](../rulings.md#r-208) · [Q-173](../rulings.md#q-173转移有效自身状态见-r-208)                                         |
| Corebox SKILLS 双面                          | Abomination 的 Transform to Beast I–III，FRONT 和 BACK 都是第 229–231 页。逐卡核对正背面、核准投影和形态切换。                    | [核准投影表](../../packages/data/src/core/heroes/annotations/abomination-projection-data.ts) · [R-212](../rulings.md#r-212) |

### 验收

用未登记的同义图样验证属性卡可以按位置确认。覆盖错行、错段、跨栏和印刷数值漂移的拒绝行为。重建发布目录并比较字节，跑受影响的英雄结算和旧档回放。若出现真正缺页或语义疑义，在本页补具体位置与请求。
