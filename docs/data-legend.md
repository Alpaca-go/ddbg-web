# 卡面图标图例与双层语义表

全仓图标语义与构建期印刷哈希归类位于 [`packages/data/dictionary/`](../packages/data/dictionary)。本仓库不放卡图，本文件也不贴图、不链外部图片。规范化发布数据位于 [`packages/data/normalized/`](../packages/data/normalized)（`ddbg-normalized-v2`），仅引用表 A 语义 `key` 并过滤纯美术/排版标记；未归类的印刷哈希继续按 [R-048](./rulings.md#r-048) 标成未验证。

## 现行双层架构（表 A + 表 B）

图标体系已完成全仓收敛（见 [图标语义效果解释表方案](./plans/PLAN-2026-12-02-icon-semantic-v2.md)），取消 v1.8 旧词典与过渡派生文件，保留两张职责分离的正式表：

1. **表 A：语义与效果解释表 [`icon-effects.json`](../packages/data/dictionary/icon-effects.json)**（`ddbg-icon-effects-v1`，永久保留）
   - 收录 **66 条** 核心游戏语义（涵盖 `effect`、`stat`、`target`、`stance`、`resource`、`board_and_rule` 6 类角色、中英文展示文案、规则摘要与引擎/Curio 原语模板）以及 **31 条** `artIgnoreKeys`（纯插画、排版底板、边框与引导箭头等美术忽略分类）。
   - 前端 UI、构建器、规则引擎边界与校验模块统一通过 `packages/data/src/shared/dictionary/icon-effects.ts` 查表。
2. **表 B：构建期印刷哈希归类表 [`glyph-map.json`](../packages/data/dictionary/glyph-map.json)**（`ddbg-glyph-map-v1`，构建期独立唯一真源）
   - 收录 **1,324 条** 唯一 10 位 hex 印刷哈希（与 `packages/data/extract/` 原始提取的 `iconId` 聚类 id 对应），逐条映射到表 A 的正式语义 `key` 或 `art_ignore`（附 `artCategory`）。
   - 当前 **1,324 / 1,324 条已全部拍板归类，未审项（`needs_review` / `unsure` / `unreviewed`）为 0**。
   - 表 B 仅在构建期经 `packages/data/src/shared/dictionary/glyph-map.ts`（`resolveGlyph` / `resolveGlyphEffect`）解析，不进入前端包、不进入规则引擎、不展开进 `normalized/` 发布 JSON。

## 状态口径与未验证规则

| status                                   | 说明                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| `confirmed`                              | Kyries 人工审阅确认，可直接映射至表 A 语义或 `art_ignore`。                    |
| `confirmed_rulebook`                     | 官方规则书页码给出含义并经 Kyries 批准（R-001，只认官方规则书，不采信 FAQ）。  |
| `decor`                                  | 非游戏图标（装饰、边框、画面碎片），在表 B 归入 `art_ignore`。                 |
| `needs_review` / `unsure` / `unreviewed` | 待审占位状态（当前表 B 中条数为 0）；如遇未收录扩展哈希仍按 R-048 标成未验证。 |

- **发布层图标引用（v2）**：每条已归类图标仅输出 `{ key, naming, value? }`（纯表 A 规范语义 `key`，零 10 位哈希、零逐卡中文释义冗余）；所有 `art_ignore` 哈希在构建期自动过滤。
- **未归类扩展哈希（R-048）**：若原始提取中出现表 B 尚未收录的 10 位哈希，发布层保留 `{ key: null, naming: "unverified" }` 并将所在卡牌标为 `verification.unverified: true`（`reasons: ["unverified_icon"]`），在进入可用卡池前保持阻断。展示文本行中的纯 `{unverified_icon}` 占位行与行首独立前缀会在构建期裁剪，内嵌于真实英文规则句中的占位标记继续保留以供复核。

## 维护与校验流程

新增和修改内容遵循 [内容图标语义、裁定引用与效果解耦规范](./plans/content-icon-semantic-workflow.md)：

1. **裁定绑语义 `key`，不绑哈希**：新出现的印刷哈希先对照原件与上下文确认语义；复用已有语义时直接向 `packages/data/dictionary/glyph-map.json` 追加条目（指向表 A 已有 `key` 或 `art_ignore`）。
2. **新增游戏语义才改表 A**：确实出现新游戏机制时，在 `docs/rulings.md` 登记裁定并在 `packages/data/dictionary/icon-effects.json` 新增一条带角色、原语定义与中英文说明的词条。
3. **不要自动合并**：同形不同义（如 Mark 与技能编号、抗性栏与攻击效果行）以卡面出现位置与核准规则为准，不按像素相似度盲目合并。
4. **门禁校验**：

```bash
node tools/pipeline/scripts/build-glyph-map.mjs --check
```

- 根目录 `pnpm lint` 自动运行 `build-glyph-map.mjs --check`，强制校验表 B 的 schema、唯一 10 位哈希、连续 `rank`、零未审项、表 A 引用完整性（非 `art_ignore` 必须命中表 A `entries`，`art_ignore` 的 `artCategory` 必须命中表 A `artIgnoreKeys`）以及 Prettier 格式。
- 单元测试由 `packages/data/tests/shared/dictionary/icon-effects.test.ts` 与 `packages/data/tests/shared/dictionary/glyph-map.test.ts` 覆盖。

## 历史演进与归档

- 早期核心盒词典（v1.1–v1.8，含 2026-10-06 人工审阅、2026-10-07 规则书页码确认、2026-10-11 R-061 Wound 合并、2026-10-12 R-064 Curio 核对）与后续扩展补充映射（`print-icon-additions.json`）、过渡语义目录（`icon-semantics-v1.json`）、`start_locations_by_placement.csv` 已在 Stage 5B 正式退役移除。
- 历史中文变更日志（`icon-dictionary-v1.1`–`v1.8-CHANGELOG.md`、`print-icon-additions-CHANGELOG.md`）与 Stage 3/4 人工拍板覆盖记录（`glyph-overrides.json`）已归档至 [`docs/archive/dictionary/`](./archive/dictionary/)，仅供追溯查阅。
- Musketeer 早期未在核心盒 v1.8 批次内，自 2026-11-21 起已按 R-200 纳入 18 名正式常驻英雄选池，其技能与属性图标现统一归入表 A / 表 B。
