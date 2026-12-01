# 核心盒饰品使用窗口与旧档记录（2026-12-01）

核心盒 38 张饰品、76 个正置／倒置半面。印刷双面由 `CORE_TRINKET_BINDINGS` 的整面签名核准，
`buildTrinkets` 逐卡核对名称、等级、半面朝向与每段文字／图样。2026-12-01 批次在构建时增加
「攻击／状态参数 × 整面签名」交叉校验：`ATTACK_TRINKET_RULES` 与 `STATUS_CHARM_RULES` 的
Crit／Acc／Damage／Wound／Stress 数值、姿态与光照条件必须出现在同一张卡的已核准签名里，
防止签署与引擎使用规则各写一份后静默漂移。发布目录无字段变化。

## 使用窗口

| 窗口                         | 卡                                                                    | 消费者                                                                                               |
| ---------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 攻击（技能骰）               | p001、p002、p006、p007、p009、p013、p014、p021、p025、p026、p031–p034 | `battle-attack-trinkets`、`battle-trinket-ability`、`battle-damage-stone`、`battle-fortunate-armlet` |
| 命中追加状态                 | p003、p004、p008、p011                                                | `STATUS_CHARM_RULES` + `trinket-reactions`                                                           |
| 受伤反应（闪避／减伤／状态） | p010、p015、p018、p019、p022、p023、p029                              | `damageTrinketReaction`、`core-trinket-free`                                                         |
| 治疗／受治反应               | p020、p023                                                            | `healingTrinketReaction`                                                                             |
| 探索骰                       | p012                                                                  | `trinket-exploration-reactions`                                                                      |
| 露营（柴火休息）             | p024                                                                  | `campingTrinketReaction`（Forward Camps 不调用）                                                     |
| 侦察／光照                   | p005、p019、p021、p026                                                | `trinket-reactions`、`core-trinket-free`                                                             |
| 疾病替换                     | p016                                                                  | `conditions`                                                                                         |
| 主动使用（战斗／地牢）       | p015、p017、p018、p027、p028、p029、p030、p035、p036、p037、p038      | `battle-free-trinkets`、`core-trinket-free`                                                          |
| 移动／属性                   | p010                                                                  | `battle-hero-movement`、`trinket-reactions`                                                          |

38 张均有对应窗口或经攻击／状态表结算；未发现只有印刷效果而没有消费者的卡。

## 旧档精确记录

`trinket-save-upgrade.ts` 只改写明确批准过的旧元数据，匹配采用键序无关的完整对象比较；
不替换持牌、牌序、选择、RNG 或英雄数据。保留的旧记录：

- 受影响卡：p010、p016、p019、p029、p038。
- 旧图样词条：`dodge@458` → `trinket_stat_glyph`、`draw_negative_quirk@955` → `trinket_picture`、
  `compare_gte@775` → `compare_lte`（仅上述卡的旧快照）。
- p016 正面旧行不含疾病图样时，改写为两段纯文本后与当前卡比较。

这些记录只服务旧快照识别；新发布数据与本轮守护都不依赖它们。裁定与审阅依据见
[docs/rulings.md](../rulings.md)（R-127、R-130、R-216 等）与饰品审阅记录。
