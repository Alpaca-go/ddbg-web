# 方案：图标语义效果解释表与全仓收敛（正式实施计划）

> 状态：**全部 5 个阶段已完成（2026-12-14）**。
> 本方案在 2026-12-02 设计稿基础上升级为完整收敛计划（涵盖效果解释表建设、词典双层拆分、历史未审与冲突清零、构建器与发布层全面去哈希）。
> 前置规范：[内容图标语义、裁定引用与效果解耦规范](content-icon-semantic-workflow.md)、[ID 命名规范](../id-naming-rules.md)、[图标图例与语义目录](../data-legend.md)。

---

## 1. 核心目标与终态模型

**核心定位**：开发/提取期用词典做印刷哈希归类；构建、校验、引擎边界与前端 UI 共享同一份**「语义与效果解释表（Registry）」**——一个语义词条对应一个清晰的角色、效果原语定义与展示说明，卡面只注入具体数值、目标、持续时间与触发时机。

**终态仓库结构（零双轨）**：

| 层级                              | 文件 / 职责                                                                                                                                                                                                                        | 生命周期                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **表 A：语义与效果解释表**        | `packages/data/dictionary/icon-effects.json`（及 TypeScript 强类型注册表）；每个有效游戏语义 1 条（剔除纯美术后约 100 条，数十 KB），包含 `key`、`role`、`effectSpec`（对应引擎原语与参数约束）、`display`（中英文名与规则提示）。 | **永久保留**；前端 UI、构建器、校验脚本、后续扩展包共用。    |
| **表 B：构建期哈希归类表**        | `packages/data/dictionary/glyph-map.json`；仅记录 `glyph (10-hex) → key \| "art_ignore"`、`status`、`source`。不进前端、不进引擎、不展开进发布数据。                                                                               | **开发/重印期保留**；全扩展完成且不再重跑 PDF 时可整体归档。 |
| **发布数据 (`normalized/`)**      | 卡面仅引用语义 `key` 与结构化 `rules`；移除逐卡重复的 `iconId`、`in_dictionary`、`meaning_zh`、`dictionary_version: "1.8"` 与纯排版底板标记。                                                                                      | **持续发布**；预计总体积由 9.73 MB 压至 ~3 MB。              |
| **规则引擎 (`packages/engine/`)** | 继续只执行结构化 `rules`，零 `iconId` 依赖，并移除残留的 `{self_plate}`/`{text_plate}` 过滤分支。                                                                                                                                  | **长期稳定**。                                               |

**关键边界（必须守住）**：

1. **词典定义“原语模板”，卡面注入“实例化参数”**：例如 `bleed` 绑定 `apply_status:bleed`（参数：`amount`、`duration`、`target`），不在词典里写死具体数值或替代整卡规则。
2. **泛化图标不猜具体数值**：`buff`、`debuff`、`summon`、`trap`、`curio` 等仅声明原语类别，具体增益内容、召唤目标仍以卡面核准参数为准（R-048）。
3. **语义以卡面栏位为准**：抵抗栏（`*_resist`）与效果行、点亮与未点亮姿态维持独立 `key`，不做隐式合并。
4. **未归类禁止发布**：构建期遇到未在表 B 归类的哈希立即报错/拒绝发布（R-048），新目录不保留 `unknown_*` 占位。

---

## 2. 当前基线数据（2026-12-13 实测）

| 项             | 现状                                                                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 词典总哈希     | **1,248 条**（`icon-dictionary-v1.8.json` 983 + `print-icon-additions.json` 265）；含已确认 996、`decor` 113、`unreviewed` **138**、`needs_review` **1**（rank 335）、历史冲突 `inconsistencies` **18 组** |
| 现有语义 key   | **122 个**（覆盖 1,109 个已确认/decor 哈希），其中拟保留 **105 个**（710 哈希）、拟剔除为 `art_ignore` **17 个**（399 哈希）                                                                               |
| 冗余词典文件   | `icon-dictionary-v1.8.csv`（372 KB 重复表）、`icon-dictionary-v1.1`–`v1.8-CHANGELOG.md`（8 份历史变更日志）、派生索引与语义 JSON 两份                                                                      |
| 规则引擎耦合   | `packages/engine/src/` 仅 1 处可选类型字段 `iconId?: string`（`hero-skill.ts`），另有 4 处 `{self_plate}`/`{text_plate}` 过滤                                                                              |
| 前端 UI 耦合   | `apps/web/` 仅 **4 个文件**（`battle-data-plugin.ts`、`battle-data.d.ts`、`battle-data-shared.ts`、`skill-card-text.tsx`）                                                                                 |
| 数据构建器耦合 | `packages/data/src/` 共 **94 个文件**（`printIcon` 165 处、`printSourceIcon` 387 处、`printLine` 232 处、`createIconLookup` 12 处；其中 `core/tiles` 占 35 个文件）                                        |
| 测试与发布数据 | `packages/data/tests/` **63 个** + `packages/engine/tests/` **13 个**测试文件；`packages/data/normalized/` 共 **73 个 JSON（9.73 MB）**                                                                    |

---

## 3. 表 A 语义与效果解释表：122 个现有 key 完整分类基准

以下清单完整覆盖 `icon-semantics-v1.json` 全部 **122 个 key**（零遗漏、零重复），作为 Stage 1 建模的直接输入。

### 3.1 `effect`（25 条：直接绑定引擎/数据可执行原语）

| key                              | 中文名            | 对应原语 / 效果族                                      | 卡面注入参数 / 备注                               |
| -------------------------------- | ----------------- | ------------------------------------------------------ | ------------------------------------------------- |
| `bleed`                          | 流血              | `status:bleed`（`STATUS_DEFINITIONS.bleed`）           | `amount`, `duration`, `target`（Curio 固定 1·3t） |
| `blight`                         | 腐蚀              | `status:blight`（`STATUS_DEFINITIONS.blight`）         | `amount`, `duration`, `target`（Curio 固定 1·3t） |
| `bleed_blight`                   | 流血+腐蚀         | `status_pair:[bleed, blight]`                          | 同步施加或清除两种持续伤害                        |
| `stun`                           | 眩晕              | `status:stun`（`STATUS_DEFINITIONS.stun`）             | `duration`, `target`                              |
| `buff`                           | 增益              | `status:buff`（`STATUS_DEFINITIONS.buff`）             | `duration`, `target` + 增益明细（Curio 固定 2t）  |
| `debuff`                         | 减益              | `status:debuff`（`STATUS_DEFINITIONS.debuff`）         | `duration`, `target` + 减益明细（Curio 固定 2t）  |
| `mark`                           | 标记              | `status:mark`（`STATUS_DEFINITIONS.mark`）             | `duration`, `target`                              |
| `guard`                          | 守护              | `status:guard`（`STATUS_DEFINITIONS.guard`）           | `duration`, `target`                              |
| `riposte`                        | 反击              | `status:riposte`（`STATUS_DEFINITIONS.riposte`）       | `duration`, `target`                              |
| `protection`                     | 防护              | `status:protection`（`STATUS_DEFINITIONS.protection`） | `duration`, `target`                              |
| `shuffle`                        | 位移              | `shuffle`                                              | `direction(push/pull)`, `distance`, `target`      |
| `damage`                         | 伤害              | `deal_damage`                                          | `amount`（含命中/暴击栏位）                       |
| `crit_damage`                    | 暴击伤害          | `deal_crit_damage`                                     | `amount`                                          |
| `wound`                          | 创伤              | `suffer_wound`                                         | `amount`（不可防御直接创伤）                      |
| `heal`                           | 治疗              | `heal`                                                 | `amount`, `target`                                |
| `damage_or_heal_combined_marker` | 伤害/治疗组合标记 | `combined_damage_or_heal`                              | 需结合技能 `combinedHealMarker` 与卡面栏位        |
| `stress`                         | 压力              | `change_stress`                                        | `amount`（正加负减；Curio 固定 +1）               |
| `light`                          | 光照              | `change_light`                                         | `delta`（-5..+5）                                 |
| `gold`                           | 金币              | `change_gold`                                          | `amount`（Curio 为 5/10）                         |
| `disease`                        | 疾病              | `draw_disease`                                         | `count`（默认 1；也用作疾病卡语义标记）           |
| `draw_positive_quirk`            | 抽正面怪癖        | `draw_quirk:positive`                                  | `count`（默认 1）                                 |
| `draw_negative_quirk`            | 抽负面怪癖        | `draw_quirk:negative`                                  | `count`（默认 1）                                 |
| `draw_trinket`                   | 抽饰品卡          | `draw_trinket`                                         | `count`（默认 1）                                 |
| `roll_for_provisions`            | 掷补给骰          | `roll_provision`                                       | `count`（默认 1）                                 |
| `summon`                         | 召唤              | `summon_monster`                                       | 召唤目标怪物与数量由卡面规则指定                  |

### 3.2 `stat`（5 条：属性与暴击）

`life`（生命值）、`dodge`（闪避）、`speed`（速度）、`range`（射程）、`crit`（暴击标记）。

### 3.3 `resist`（4 条：抗性 / 免疫栏）

`bleed_resist`、`blight_resist`、`debuff_resist`、`shuffle_resist`。

### 3.4 `target`（5 条：作用范围与目标限定）

`self_effects`（自身效果区）、`target_effects`（目标效果区）、`target_hero`（目标：英雄）、`target_monster`（目标：怪物）、`target_hero_or_monster`（目标：英雄或怪物）。

### 3.5 `stance`（32 条 → 消歧后收敛至 28 条）

- **技能/怪物姿态（18 条）**：`stance_{aggressive,defensive,ranged,support}_{lit,unlit,monster_slot}`（12 条）、`stance_{defensive,ranged}_large_monster`（2 条）、`stance_{defensive,ranged,support}_inline`（3 条）、`stance_ranged_abomination_row`（1 条，**Stage 3 确认 lit/unlit 后归并**）。
- **怪物姿态栏复合标记（3 条）**：`monster_stance_slot_ranged_support`、`monster_stance_slot_with_skill_numbers`、`monster_stance_row_marker`。
- **起始部署位（11 条）**：`start_{hero,monster}_{aggressive,defensive,ranged,support}`（8 条），外加 3 条历史混聚占位 `start_any_defensive`、`start_hero_any`、`start_monster_any`（**Stage 3 按 `start_locations_by_placement.csv` 拆清后下线**）。

### 3.6 `resource`（8 条：补给、道具与怪癖引用）

`provisions`、`bandages`、`food`、`potion`、`tool_provision`、`torch_provision`、`quirk`、`negative_quirk`。

### 3.7 `board_and_rule`（26 条：骰面、比较符、版图几何与探索标记）

- **骰面与比较（5 条）**：`d10`、`wild_face`、`compare_gte`、`compare_lte`、`value_badge`。
- **版图几何与标记（12 条）**：`area_marker`、`area_d10_marker`、`high_ground`、`occupancy_limit`、`occupancy_pips`、`occupancy_pips_with_area_marker`、`occupancy_pips_with_high_ground`、`occupancy_pips_with_high_ground_and_area_marker`、`loot_token_placement`、`room_number`、`room_type`、`token_colour`。
- **探索与卡面规则标记（9 条）**：`curio`、`trap`、`rubble`、`hunger`、`location`、`preparation_days`、`monster_support`、`skill_number`、`level_badge`。

### 3.8 `art_ignore`（17 条，剔除出表 A，仅留在表 B 标记忽略）

| 子类                        | key 清单                                                                                                                              | 当前残留代码引用与迁移注意                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 纯装饰 / 插画（8 条）       | `decor`、`banner_ornament`、`skill_art`、`hero_portrait`、`trinket_picture`、`hero_emblem`、`quirk_disease_card_emblem`、`pa_heading` | **高危注意点**：`h12-man-at-arms.ts`、`h13-flagellant.ts`、`h18-musketeer.ts` 中存在被历史误聚类进 `skill_art` 的真实语义图标（如压力/防护行），必须在 Stage 3 将误并哈希拆回对应语义后再整体忽略 `skill_art`。 |
| 排版边框 / 文字底板（6 条） | `res_panel`、`self_plate`、`target_plate`、`text_plate`、`skill_level_frame`、`monster_stance_slot_frame`                             | 当前 `hero-*.build.ts`、`monster-attacks.build.ts`、`monster-effect-plan.ts`、`necromancer-i-skill.ts`、`hero-skill.ts` 里存在硬编码过滤；Stage 4 统一由归一化层丢弃后删去所有分散过滤。                        |
| 印刷引导箭头（3 条）        | `d10_result_guide_arrow`、`card_back_marker_red_down_arrow`、`card_back_marker_yellow_down_arrow`                                     | `approved-resolve-icons.build.ts` 与 `verified-resolve-triggers.build.ts` 仍在用它们校验意志卡行签名；Stage 4 迁移 `hamlet` 类别时一并转为语义/核准字段驱动后下线。                                             |

---

## 4. 数据 Schema 草案

### 4.1 表 A：`packages/data/dictionary/icon-effects.json`

```jsonc
{
  "schema": "ddbg-icon-effects-v1",
  "entries": [
    {
      "key": "bleed",
      "role": "effect",
      "display": {
        "en": "Bleed",
        "zh": "流血",
        "summaryZh": "受影响单位在回合开始时承受对应点数的流血创伤。",
      },
      "effect": {
        "primitive": "apply_status",
        "status": "bleed",
        "params": ["amount", "duration", "target"],
        "curioDefault": { "type": "status", "kind": "bleed", "amount": 1, "duration": 3 },
      },
    },
  ],
}
```

### 4.2 表 B：`packages/data/dictionary/glyph-map.json`（构建期专用）

```jsonc
{
  "schema": "ddbg-glyph-map-v1",
  "glyphs": [
    {
      "glyph": "784ec4fe7a",
      "target": "bleed",
      "status": "confirmed",
      "source": "kyries_review_2026-10-06",
    },
    {
      "glyph": "6e265a35fe",
      "target": "art_ignore",
      "artCategory": "banner_ornament",
      "status": "confirmed",
      "source": "kyries_review_2026-10-06",
    },
  ],
}
```

- 表 B 中每个 10 位哈希唯一；所有非 `art_ignore` 的 `target` 必须存在于表 A 中（由 Zod schema + 测试强制校验）。
- 兼容过渡期（Stage 2–4），保留 `rank` 可选字段以便兼容既有 `printIcon(key, rank)`；Stage 4 全量迁移完成后移除 `rank`、`print-icon-index.json` 与 `print-icons.ts`。

---

## 5. 分阶段实施路线（每阶段拆成 ≤600 行小 PR）

| 阶段                                               | 目标与主要改动                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 预估 PR 数        | 验收标准                                                                                                                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Stage 1：效果解释表核心 + 前端与试点接入**       | 1. 落地 `icon-effects.json` + `packages/data/src/shared/icon-effects/`（schema、强类型注册表、查询与效果构造辅助）及单元测试。<br>2. 改造 `apps/web/` 4 个文件：`virtual:battle-icon-labels` 改为读取表 A，按语义 `key` 展示中文与 tooltip，断开前端对 1,248 条哈希词典的依赖。<br>3. 试点改造 `curios` 效果行构建与英雄状态校验，改为从表 A 拉取 `curioDefault` 与状态原语定义。                                                                                                    | 2–3 PR            | `pnpm typecheck && pnpm lint && pnpm test && pnpm build` 全绿；前端不再 import `loadIconDictionary`；表 A 与 `STATUS_DEFINITIONS` / `curioEffectSchema` 一致性测试通过。 |
| **Stage 2：词典双层拆分与冗余清理**                | 1. 生成 `glyph-map.json`（由 v1.8 + additions 合并，确保 1,248 条往返无损）；`loadIconDictionary()` 过渡适配表 A + 表 B。<br>2. 删除重复的 `icon-dictionary-v1.8.csv`，将 `icon-dictionary-v1.1`–`v1.8-CHANGELOG.md` 归档至 `docs/archive/dictionary/`。<br>3. 升级 `tools/pipeline/scripts/` 与 `pnpm lint`，校验表 A / 表 B 引用完整性。                                                                                                                                           | 2 PR              | 表 A + 表 B 覆盖全部现有构建，重建所有 `normalized/` 差异为 0；`pnpm lint` 含文档链接检查全绿。                                                                          |
| **Stage 3：历史债清零（未审 + 冲突 + 误聚类）**    | 1. 编写只读位置审计脚本，输出 138 条 `unreviewed` + 1 条 `needs_review`（rank 335）+ 18 组 `inconsistencies`（含 `skill_art` 误并、`start_*_any`、`stance_ranged_abomination_row`）的卡面位置证据报告。<br>2. 由 Kyries 分 1–2 轮集中拍板，结果写入表 B（归入表 A 语义或 `art_ignore`）并更新裁定/审阅记录。<br>3. 清理 `start_locations_by_placement.csv` 依赖与 4 条混聚/待消歧 key。                                                                                              | 1–2 轮审阅 + 2 PR | 表 B 中 `unreviewed = 0`、`needs_review = 0`、`inconsistencies = 0`；无效果行误标 `skill_art`。                                                                          |
| **Stage 4：构建器全面迁至语义驱动（94 文件分批）** | 按类别逐批淘汰 `printIcon`（165）、`printSourceIcon`（387）、`printLine`（232）与分散的底板过滤：<br>4A：`curios`（4 包）+ `hamlet`（6 文件）<br>4B：`trinkets` + `rooms`<br>4C：`quests`（4 包）<br>4D：`monsters`（4 包）<br>4E：`heroes`（4 包 + 注解层）<br>4F：`tiles`（`core/tiles` 35 文件 + 扩展 3 文件）<br>4G：清理引擎 4 处 `{self_plate}`/`{text_plate}` 过滤并删除 `print-icons.ts`、`print-icon-index.json`。                                                          | 7–8 PR            | `packages/data/src` 与 `packages/engine/src` 零 `printIcon` / `printSourceIcon` / `printLine` 引用；每批完成后相关定向测试 + 全仓闸门通过。                              |
| **Stage 5：发布层 v2 瘦身与收尾**                  | 1. 发布格式切换为纯语义 `key` 引用（移除逐卡展开的 `iconId`、`in_dictionary`、`meaning_zh`、`dictionary_version: "1.8"`），过滤所有 `art_ignore`。<br>2. 重新生成 73 个 `normalized/*.json`，验证体积从 9.73 MB 降至 ~3 MB。<br>3. 更新 76 个测试与存档兼容/回放验证；删除旧 `icon-dictionary-v1.8.json`、`print-icon-additions.json`、`icon-semantics-v1.json`。<br>4. 同步更新 `docs/data-legend.md`、`docs/content-data-conventions.md` 与 `docs/README.md`，跑 Playwright 冒烟。 | 2–3 PR            | `normalized/` 零哈希与零重复释义；全仓 `typecheck` / `lint` / `test` / `build` / `test:e2e` 全绿。                                                                       |

---

## 6. 当前进度与下一步

- **当前进度**：
  - 已完成全仓耦合盘点、122 个语义 key 分类基准与分阶段实施计划定稿（2026-12-13，Kyries 已确认 §3 分类与 `icon-effects.json` / `glyph-map.json` 命名）。
  - **Stage 1 / PR 1 已完成**：
    - 新增表 A [icon-effects.json](../../packages/data/dictionary/icon-effects.json)（105 条正式语义与效果定义 + 17 条 `artIgnoreKeys`）；
    - 新增强类型注册表模块 [icon-effects.ts](../../packages/data/src/shared/dictionary/icon-effects.ts) 与 `packages/data/src/index.ts` 导出，提供 `loadIconEffectsCatalog`、`getIconEffect`、`requireIconEffect`、`isArtIgnoreKey`、`resolveIconDisplay`、`buildCurioEffectFromIcon`；
    - 前端 [battle-data-plugin.ts](../../apps/web/battle-data-plugin.ts)、[battle-data.d.ts](../../apps/web/src/battle-data.d.ts) 与 [skill-card-text.tsx](../../apps/web/src/battle/skill-card-text.tsx) 已切断 `loadIconDictionary` 依赖，改为按语义 `key` 读取表 A 展示中文名称与规则提示并自动忽略美术/排版标记；
    - 补充 [icon-effects.test.ts](../../packages/data/tests/shared/dictionary/icon-effects.test.ts)、[skill-card-text.test.tsx](../../apps/web/src/battle/skill-card-text.test.tsx) 与 `battle-data-shared.test.ts` 校验用例，同步更新 [smoke.spec.ts](../../apps/web/e2e/core/smoke.spec.ts) 两处旧词典文案断言。
  - **Stage 1 / PR 2 已完成**：
    - 在 [icon-effects.ts](../../packages/data/src/shared/dictionary/icon-effects.ts) 与 [printed-row.ts](../../packages/data/src/shared/curios/printed-row.ts) 补齐 `curioIconKeyOfEffect`、`curioPrintedValueOfEffect`、`legacyIconKindOf`；
    - Corebox、Weald、Cove、Warrens 四包的 `curio.build.ts` 全部改为从表 A 实例化 `CurioEffect`；
    - 英雄状态与属性位置核准构建器（[reviewed-status-print.ts](../../packages/data/src/core/heroes/annotations/reviewed-status-print.ts)、[hero-attribute-print.build.ts](../../packages/data/src/core/heroes/hero-attribute-print.build.ts)）切至表 A，全仓源码零 `icon-semantics-v1.json` 引用。
  - **Stage 2 已完成**：
    - 新增 [build-glyph-map.mjs](../../tools/pipeline/scripts/build-glyph-map.mjs) 并生成表 B [glyph-map.json](../../packages/data/dictionary/glyph-map.json)（1,248 条无损合并，227 KB），纳入 `pnpm lint` 强校验；
    - 新增 [glyph-map.ts](../../packages/data/src/shared/dictionary/glyph-map.ts)（提供 `loadGlyphMap`、`resolveGlyph`、`resolveGlyphEffect`）与 [glyph-map.test.ts](../../packages/data/tests/shared/dictionary/glyph-map.test.ts)；
    - 删除冗余的 `icon-dictionary-v1.8.csv`（372 KB），将 v1.1–v1.8 历史 CHANGELOG 归档至 `docs/archive/dictionary/`，并同步更新 `.prettierignore`、`.gitattributes` 与文档链接。
  - **Stage 3 已完结（2026-12-13）**：
    - 按 Kyries 拍板完成表 A 深度瘦身（由 122 条旧语义收敛至 **66 条核心语义 + 31 条 `artIgnoreKeys`**）：
      - 4 条 `*_resist` 合并回 `bleed`/`blight`/`debuff`/`shuffle`（移除 `resist` 角色，保留 6 类角色）；`crit_damage` 合并回 `damage`；`bleed_blight` 拆回 `bleed`（`r280`）与 `blight`（`r342`）；`room_type` 拆为 7 条独立 `room_*`；`loot_token_placement` 更名为 `loot_token`；怪癖收敛为 `quirk` / `positive_quirk` / `negative_quirk`；
      - 3 条 `occupancy_pips_with_*` 合并回 `occupancy_pips`；`stance` 32 条收敛为 **4 条通用姿态**（`stance_aggressive` / `stance_defensive` / `stance_ranged` / `stance_support`），暗灯 `stance_*_unlit` 归 `art_ignore:stance_unlit`，11 条板块起始位 `start_*` 归 `art_ignore:tile_start_marker`；
      - `damage_or_heal_combined_marker`（治疗图底图碎片）、3 条怪物姿态栏边框、`token_colour`、`level_badge`、`skill_number`、`room_number`、`value_badge`、`location` 与 `room_minimap_art` 全部移入 `artIgnoreKeys`；
    - [glyph-overrides.json](../archive/dictionary/glyph-overrides.json) 共收录 **141 条** Stage 3 人工拍板，重新生成表 B `glyph-map.json` 后全仓 **1,248 / 1,248 条印刷哈希 100% 归类完成（未审项清零至 0）**，并在 [glyph-map.test.ts](../../packages/data/tests/shared/dictionary/glyph-map.test.ts) 锁定 `unsettled === 0` 门禁。
  - **Stage 4A 已完成（2026-12-14）**：
    - 在 [printed-row.ts](../../packages/data/src/shared/curios/printed-row.ts) 新增共享的 `extractCurioEffectIcons`、`assertCurioIconMatchesEffect`、`resolveCurioEffectFromGlyph`；
    - Weald、Cove、Warrens 三包 `curio.build.ts` 与核心 `approved-resolve-icons.build.ts` 已全面清除 `printIcon` / `printSourceIcon` / `hasPrintIconMeaning`，改由表 B + 表 A 语义驱动（Cove Curio 64 行直接由表 B 哈希归类 → 表 A 效果表动态实例化），重生成 `print-icon-index.json` 瘦身掉 55+ 条无用来源定位器。
  - **Stage 4B 已完成（2026-12-14）**：
    - [trinket-bindings.ts](../../packages/data/src/core/trinkets/trinket-bindings.ts) 与 [trinket-print-alignment.ts](../../packages/data/src/core/trinkets/trinket-print-alignment.ts) 移除全部 ~72 处 `printIcon(...)` 硬编码，改为按表 A 规范语义 key（经 `canonicalSemanticKey` 归并）核对双面文本与 p013 正面姿态；
    - [core/rooms/stygian-rooms.build.ts](../../packages/data/src/core/rooms/stygian-rooms.build.ts) 与 [weald/rooms/stygian-rooms.build.ts](../../packages/data/src/weald/rooms/stygian-rooms.build.ts) 移除全部 `printLine` / `{extract:...}`，改为经表 B `resolveGlyphEffect` 渲染可读语义文本并校验；
    - 同步更新 [icon-expansion.test.ts](../../packages/data/tests/shared/dictionary/icon-expansion.test.ts)、[trinket-metadata.build.test.ts](../../packages/data/tests/core/trinkets/trinket-metadata.build.test.ts) 与 [battle-attack-trinkets.test.ts](../../packages/engine/tests/shared/battle/battle-attack-trinkets.test.ts)，锁定“拒绝语义漂移/未核实、接受同义印刷变体”的新契约。
  - **Stage 4C 已完成（2026-12-14）**：
    - 在 [glyph-overrides.json](../archive/dictionary/glyph-overrides.json) 与 [build-glyph-map.mjs](../../tools/pipeline/scripts/build-glyph-map.mjs) 补录 16 条 Weald/Warrens 任务卡扩展哈希（房间代币、数量角标、补给、等级徽章与地点标识）并将任务专用 `r167` 升格为 `room_empty`，表 B 总计 1,264 条且未审项保持 0；
    - 新增共享模块 [quest-footer-icons.ts](../../packages/data/src/shared/quests/quest-footer-icons.ts)，统一由表 B → 表 A 7 条 `room_*` 语义驱动 4 包任务卡的等级行校验、底栏房间分布解析与规则行语义渲染；
    - 全面清除 Weald / Cove / Warrens 任务构建器与 [runtime-quest-flags.ts](../../packages/data/src/cove/quests/runtime-quest-flags.ts) 中的 `printIcon` / `printSourceIcon` / `printLine` 与分包哈希表（`COVE_UNCLEAN_BY_QUEST` 改为语义 `effectKey: "blight"`），并清净重生成 Cove `quest_cards.json` / `higher_quests.json`（移除 `distribution.source` 中的硬编码哈希串）与 `print-icon-index.json`。
  - **Stage 4D 已完成（2026-12-14）**：
    - 在 [glyph-overrides.json](../archive/dictionary/glyph-overrides.json) 补录 Uca Major 扩展流血抗性哈希（`8caa75b6bb` → `bleed`），表 B 总计 1,265 条且未审项保持 0；
    - 清除 Corebox 怪物池（[monster-pool.build.ts](../../packages/data/src/core/monsters/monster-pool.build.ts)、[darkest-monster-pool.build.ts](../../packages/data/src/core/monsters/darkest-monster-pool.build.ts)）与 Cove 怪物体系（[monster-profiles.ts](../../packages/data/src/cove/monsters/monster-profiles.ts)、[monster-attack-print.build.ts](../../packages/data/src/cove/monsters/monster-attack-print.build.ts)、[monster-print.build.ts](../../packages/data/src/cove/monsters/monster-print.build.ts)、[cove-compatibility.ts](../../packages/data/src/shared/monsters/cove-compatibility.ts)）中的全部 `printIcon` / `printSourceIcon` 与 55 处印刷哈希签名，全面改为表 B → 表 A 可读语义签名与防御集合核对，并重生成 Cove `monster_medium.json` / `monster_large.json` 与 `print-icon-index.json`；
    - 清理 8 处跨怪物/英雄/引擎的旧 `*_resist` 特判分支，统一经 `canonicalSemanticKey` 收敛至表 A 核心语义，并同步 5 个 Boss 单元测试（全仓 `monsters/` 与 `bosses/` 零 `printIcon` / `printSourceIcon` / `printLine`）。
  - **Stage 4E 已完成（2026-12-14）**：
    - [bounty-statuses.ts](../../packages/data/src/core/heroes/annotations/bounty-statuses.ts) 与 [patch-helpers.ts](../../packages/data/src/core/heroes/annotations/patch-helpers.ts) 移除 `hasPrintIconMeaning`，改为经表 B `resolveGlyphEffect` 与表 A `canonicalSemanticKey` 核对英雄注解图标语义；
    - 同步清理 9 个英雄数据测试文件（`h16-shieldbreaker`、`bounty-hunter-stat`、`core-trio-stat`、`grave-occultist-stat*`、`hero-bounty-statuses`、`hero-higher-defence`、`hero-stat`、`plague-doctor-stat`）中的全部 `printIcon` / `printSourceIcon` / `printLine`，全仓 `heroes/` 源码与测试实现零旧印刷图标辅助引用，并重生成 `print-icon-index.json`。
  - **Stage 4F-1 已完成（2026-12-14）**：
    - 新增共享模块 [tile-semantic-text.ts](../../packages/data/src/shared/tiles/tile-semantic-text.ts)（基于表 B `resolveGlyphEffect` 提供 `renderTileSemanticLine` 与 `stripIconTokens`）；
    - 对齐 Cove 的无哈希板块几何模型，移除 Weald（12 面 + 3 份 Boss 板块）、Warrens（12 面）与 Corebox Ruins（1–13 号板块）在 `deployment.markers`、`specialRegions`、`printedMarkers`、`printedLoot` 中的全部冗余 `iconId` 哈希，并改用语义文本断言重构 Ruins 10–13 号 Boss 房来源与标签校验；
    - 全仓 `weald/tiles`、`warrens/tiles`、`cove/tiles` 及 `core/tiles/ruins-*` 源码与测试已实现零 `printIcon` / `printSourceIcon` / `printLine`，清净重生成三包 `room_tile_geometry.json` 与 `print-icon-index.json`。
  - **Stage 4F-2 已完成（2026-12-14）**：
    - 在 [glyph-overrides.json](../archive/dictionary/glyph-overrides.json) 补录 3 条已核实的核心地牢板块哈希（高地 `78197bdba8` → `high_ground`、圣殿骑士尖刺 `6e67687564` → `area_d10_marker`、巨囊紫星 `9454efcf19` → `area_d10_marker`），表 B 总计 1,268 条且未审项保持 0；
    - 在 [tile-semantic-text.ts](../../packages/data/src/shared/tiles/tile-semantic-text.ts) 补齐 `hasEffectLineIcons` 与 `countTileSemanticIcons`，并完成 `core/tiles/darkest-01..12` 全部 16 个源码文件与 12 个测试文件的语义驱动迁移，同时精简 [room-tile.build.ts](../../packages/data/src/core/tiles/room-tile.build.ts) 过渡判断；
    - 清净重生成 [corebox/room_tile_geometry.json](../../packages/data/normalized/corebox/room_tile_geometry.json) 与 `print-icon-index.json`；至此 **全仓 `packages/data/src`、`packages/engine/src` 与 `apps/web/src` 实现零 `print-icons.ts` 引用**。
  - **Stage 4G 已完成（2026-12-14，Stage 4 全阶段收官）**：
    - 清理剩余 23 个测试文件（`@ddbg/data` 14 个、`@ddbg/engine` 9 个）对 `print-icons.ts` 与 `print-icon-index.json` 的全部引用；
    - 正式删除 `packages/data/src/shared/print-icons.ts`、`packages/data/dictionary/print-icon-index.json` 与 `tools/pipeline/scripts/build-print-icon-index.mjs`，从根目录 `package.json` `lint` 移除旧索引检查，并同步更新 [content-data-conventions.md](../content-data-conventions.md)、[dictionary/README.md](../../packages/data/dictionary/README.md) 与 [tools/pipeline/README.md](../../tools/pipeline/README.md)；
    - 引擎与构建器中面向旧版 `normalized/` 的 `{self_plate}` / `{text_plate}` 兼容过滤延至 **Stage 5** 随 `normalized/` 去除 `art_ignore` 一并退场，确保零回归。
  - **Stage 5A 已完成（2026-12-14，`48f46f38`）**：
    - 全部 4 包归一化管线切换至表 B（`glyph-map.json`）+ 表 A（`icon-effects.json`），发布格式升至 `ddbg-normalized-v2`（纯表 A 语义引用 `{ key, naming, value? }`，过滤全部 `art_ignore`，移除逐卡 `iconId`、`in_dictionary`、`meaning_zh`、`dictionary_version` / `dictionaryVersion`）；
    - 全仓 72 份 `packages/data/normalized/**/*.json` 总体积由 **9.70 MB 降至 3.64 MB（-62.5%）**，实现零 10 位图标哈希与零无效表 A key；
    - 按确认的 **Option A+** 策略在 `renderSemanticText` 裁剪展示行中的纯 `{unverified_icon}` 占位行与行首独立前缀，将 `unverified_icon` 总出现次数由 **1,219 降至 162（-86.7%）**，同时严格保留 R-048 `verification.unverified` 与内嵌于英文规则句中的未核实标记；
    - 彻底移除引擎/构建器/前端中的 `{self_plate}`、`{text_plate}`、`{target_plate}`、`witchPull`、`skill_number`、`combinedHealMarker`、`STANCE_LIT`/`STANCE_UNLIT`、`SkillIconRef.iconId`、`curio.rows[].iconId` 等兼容分支，并修复 14 处扩展怪物/Boss 引擎投影的 `*_resist` 拼接残留。
  - **Stage 5B 已完成（2026-12-14，`d696a086`）**：
    - 移除 `LEGACY_SEMANTIC_KEY_ALIASES`、`LEGACY_ART_IGNORE_ALIASES`、`canonicalSemanticKey`、`legacyIconKindOf`、`createIconLookup` 与 `packages/data/src/shared/dictionary/load.ts`，精简 `dictionary/schema.ts`；
    - 正式删除 `icon-dictionary-v1.8.json`、`print-icon-additions.json`、`icon-semantics-v1.json`、`start_locations_by_placement.csv` 与 `tools/pipeline/scripts/build-icon-semantics.mjs`；
    - 归档 `glyph-overrides.json`、`print-icon-additions-CHANGELOG.md` 至 `docs/archive/dictionary/`，归档 `audit-glyph-backlog.mjs` 至 `tools/pipeline/archive/2026-12/`；
    - 重构 [build-glyph-map.mjs](../../tools/pipeline/scripts/build-glyph-map.mjs) 为独立表 B 校验器（对接表 A 强校验），更新 `extract_weald_location.py` 切至表 A + 表 B，清理/迁移旧词典相关测试，移除根 `package.json` `lint` 中的 `build-icon-semantics.mjs --check`。
  - **Stage 5C 已完成（2026-12-14，全方案收官）**：
    - 同步更新 `.gitattributes`、`.prettierignore`、[content-data-conventions.md](../content-data-conventions.md)、[data-legend.md](../data-legend.md)、[docs/README.md](../README.md)、[dictionary/README.md](../../packages/data/dictionary/README.md)、[normalized/README.md](../../packages/data/normalized/README.md) 与 [tools/pipeline/README.md](../../tools/pipeline/README.md)；
    - 最终目录 `packages/data/dictionary/` 仅保留 3 份文件：`icon-effects.json`（66 条核心语义 + 31 条 `artIgnoreKeys`）、`glyph-map.json`（1,268 条已拍板哈希、0 未审）与 `README.md`；
    - 同步清理 `apps/web/src/battle/skill-results.tsx` 与 `apps/web/e2e/core/smoke.spec.ts` 中残留的 `combinedHealMarker` 死分支，并修正全量测试暴露的 7 处旧测试 `*_resist` 夹具/断言；
    - 最终验证：`pnpm typecheck` 0 错误、`pnpm lint` 全绿（ESLint + Prettier + 包结构 + 文档链接 + `build-glyph-map.mjs --check`）、`pnpm build` 通过、全仓单元测试 751 份有效测试文件（5,847 条有效用例，另 1 份 / 6 条固有 skipped）全部通过、Playwright 冒烟 5 份 spec / 8 条核心路径用例全部一次通过。
- **结案**：Stage 1–5 全部收官，无剩余过渡兼容层或历史词典文件。
