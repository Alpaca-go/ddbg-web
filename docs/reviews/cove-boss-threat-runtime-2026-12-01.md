# Cove Boss 迫近威胁池与 Face the Threat 运行时（2026-12-01）

## 本刀已接

| 区域 | 内容 |
| --- | --- |
| 威胁池 | `locationThreatPool`：核心＋Weald＋已选 Cove 包混洗 I–III 描述卡；未选 Cove 时与旧核心＋Weald 行为一致 |
| 命令 | `establishImminentThreat` 新增 `coveHigherBosses`；`defeatedCoveBossIdentities` 存档字段 |
| R-273 | `bossScriptLocation` 识别 `boss:cove:`；`bossExpeditionRegion: cove`；地牢过滤与 Weald 对称 |
| Face the Threat | `COVE_HIGHER_BOSS_ENTRIES` + `quest-bridge` II/III 匹配；I 级 `defaultFaceTheThreatEmbarkHook` 出征门 |
| 击败记录 | `recordLocationBossDefeatsOnThreatCleared`（遗迹／Weald／Cove 分轨）；`finishDungeonBattle` 通用路径 |
| Shambler 村庄 | 既有 `shambler-hamlet-runtime` 随 `activeBossThreatScriptId` 生产挂接（Unfortunate Events / Dreamlight / Dark Sun） |
| Stygian +1 Crit | `stygian-boss-crit.ts` 已含 Cove 大型战斗卡，本刀未改数值 |

## 故意未接 / 停点

### Shambler

- 祭坛：`useShamblersAltar` 仍依赖 #845 几何核准；不改 `geometryVerified` / `usable`
- 其余按 [shambler-combat-review-2026-11-30.md](./cove-shambler-combat-review-2026-11-30.md) 已落地项，无新增口头收口

### Siren（不要口头收口）

| 项 | 状态 |
| --- | --- |
| I 级威胁池／出征门／R-036 | 已接 |
| 魅惑 Song of Desire、部分高等级被动 | 审阅稿仍 hold；`unverified` 能力不宣称收口 |
| Devour / Pressure Crash 召唤 | 脚本声明在树内；印刷逐卡审阅未完成前不扩 новых 数值 |

### Drowned Crew（不要口头收口）

| 项 | 状态 |
| --- | --- |
| I 级威胁池／出征门／R-036 | 已接 |
| 高等级锚工／技能骰表未核条目 | 保持 [drowned-crew-combat-review](./cove-drowned-crew-combat-review-2026-11-30.md) 停点 |
| 村庄封锁类被动 | 仅接描述卡与已注册脚本条目，不发明卡牌外效果 |

## 范围外（本刀不做）

- Warrens 威胁池、`origin/main` 合入、R-274 改 `docs/rulings.md`
- Stygian 正式 Cove 出征入口（#867 续）、52 行未审奇物、Uca Major / Deep Horrors 入池

## 验证

- `pnpm typecheck`
- `packages/engine/tests/cove/bosses/threat-pool.test.ts`
- `packages/engine/tests/weald/bosses/threat-pool.test.ts`（回归核心＋Weald）