# Cove Shambler I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p001`–`p006`：`combatReady` + `textOnly:false`
- `monster_large:cove:p003`–`p005`、`monster_medium:cove:p023`/`p025`/`p027`
- `room:cove:11`；`boss:cove:shambler:1`–`3`
- Stygian +1 Crit：仅 `monster_large:cove:p003`–`p005`

## Kyries t66u / t67u（2026-11-30）已落地

| 项              | 决议                                                                                |
| --------------- | ----------------------------------------------------------------------------------- |
| Speed           | Shambler 1，Tentacle 3                                                              |
| 抗性 / 免疫     | Shambler：`blight+bleed+debuff` / 免疫 `stun+shuffle`；触手：抗性 `stun`，免疫 `[]` |
| 技能 1/2 summon | 触手 &lt;2 补至 2；**ranged + support**                                             |
| Lament          | `stun` 1t + stress +1；末效 **光照 −1**（`light` 原语 → `battle.light`）            |
| 开战            | Shambler aggressive+defensive；触手 remote+support                                  |
| 选招            | 骰表接入；`unverified: false`                                                       |
| 村庄            | I Unfortunate Events 双抽；II Dreamlight；III Dark Sun（准备日 −1，min 1）          |
| Altar           | `useShamblersAltar`（C/I，Torch +1）；**1 行动**与板块落点待 #845 几何              |

构建源：语义 key，无 hash。词典新图标在 #850，不叠入 #856。

## 保持（勿回退）

dodge、II 技能 1–2 `critDamage` 3、Clapperclaw buff 2t、Torch→0、触手上限 2、Thick Darkness

## 仍待

- 祭坛花费 1 探索行动 + C/I 与 `room_tile` 对齐（#845 `geometryVerified`）
- #850：`debuff` / `light` / F7→`stun` 图标

## 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `shambler-i*.test.ts` · `stygian-boss-crit.test.ts`
