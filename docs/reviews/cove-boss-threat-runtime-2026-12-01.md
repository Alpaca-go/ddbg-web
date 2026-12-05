# Cove Boss 迫近威胁池与 Face the Threat 运行时（2026-12-01）

## 本刀已接

| 区域            | 内容                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| 威胁池          | 已选地点、该战役等级 Boss 描述卡洗入**同一堆**抽迫近威胁；Cove II/III 不绑 `wealdHigherBosses`                      |
| 命令            | `defeatedCoveBossIdentities`；升幕 `useLocationThreatPoolOnActAdvance`（对齐 #878 池语义，未合并该 PR）             |
| R-273           | `bossScriptLocation` 识别 `boss:cove:`；`bossExpeditionRegion: cove`；地牢过滤与 Weald 对称                         |
| Face the Threat | I/II/III 出征门已齐（脚本注册 + Cove 包）；沙盒勾选 Cove 启用 `locationBosses`                                      |
| 击败记录        | `recordLocationBossDefeatsOnThreatCleared`（遗迹／Weald／Cove 分轨）；`finishDungeonBattle` 通用路径                |
| Shambler 村庄   | 既有 `shambler-hamlet-runtime` 随 `activeBossThreatScriptId` 生产挂接（Unfortunate Events / Dreamlight / Dark Sun） |
| Stygian +1 Crit | `stygian-boss-crit.ts` 已含 Cove 大型战斗卡，本刀未改数值                                                           |

## 故意未接 / 停点

### Shambler

- 祭坛：`useShamblersAltar` 仍依赖 #845 几何核准；不改 `geometryVerified` / `usable`
- 其余按 [shambler-combat-review-2026-11-30.md](./cove-shambler-combat-review-2026-11-30.md) 已落地项，无新增口头收口

### Siren（不要口头收口）

| 项                                  | 状态                                                |
| ----------------------------------- | --------------------------------------------------- |
| I 级威胁池／出征门／R-036           | 已接                                                |
| 魅惑 Song of Desire、部分高等级被动 | 审阅稿仍 hold；`unverified` 能力不宣称收口          |
| Devour / Pressure Crash 召唤        | 脚本声明在树内；印刷逐卡审阅未完成前不扩 новых 数值 |

### Drowned Crew（不要口头收口）

| 项                           | 状态                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| I 级威胁池／出征门／R-036    | 已接                                                                                    |
| 高等级锚工／技能骰表未核条目 | 保持 [drowned-crew-combat-review](./cove-drowned-crew-combat-review-2026-11-30.md) 停点 |
| 村庄封锁类被动               | 仅接描述卡与已注册脚本条目，不发明卡牌外效果                                            |

## 范围外（本刀不做）

- Cove **村庄普通任务抽选**（#878）、Cove II/III 任务堆（#868）——Face the Threat **出征解析**本刀已齐，整链自然战役仍待村庄入口合入
- Warrens、`origin/main` 合入、R-274 改 `docs/rulings.md`、Stygian Cove（#867）、Uca Major 入池

## 验证

- `pnpm typecheck`
- `packages/engine/tests/cove/bosses/threat-pool.test.ts`
- `packages/engine/tests/weald/bosses/threat-pool.test.ts`（回归核心＋Weald）
