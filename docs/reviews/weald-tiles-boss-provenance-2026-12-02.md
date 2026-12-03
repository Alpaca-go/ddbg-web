# Weald 板块与 Boss 审阅出处（2026-12-02）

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

## Boss 脚本元数据（2026-12-03）

Weald 各级 Boss 的专属威胁、入锅及召唤钩子在 `rulesRef` 中使用能力卡或附属单位的 canonical ID。原脚本备注和引用按以下位置查阅。

- Hag I 的补给压力与疗养院威胁见 W4、R11、R32 和规格书 §2.3。锅的开场与变形引用 R39、R-034 和 §14.5，Hag 与锅的先攻、行动和生命周期见 R-254 至 R-256。II／III 级入锅与威胁见 R-267。
- Pounder I 的地牢威胁和村庄炮击见 Weald W4、R-258、R-259 和 R33。II／III 级威胁及出征版本见 R-268。
- Shrieker I 的行动、Nest、飞行治疗及补给威胁见 Weald W3、R-261 和 R-262。高等级威胁沿用 R-268／R-270 的版本约定。

英雄属性构建的条件防御及逐卡防御核准分别见 R-106 和 R-215。 [项目裁定](../rulings.md)
