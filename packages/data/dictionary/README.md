# 图标语义与印刷哈希词典

本目录存放全仓共用的**语义与效果解释表（表 A）**及**构建期印刷哈希归类表（表 B）**，不含图片。

## 现行双层表

- `icon-effects.json`（**表 A**）：66 条正式核心游戏语义与效果定义（含 6 类角色、引擎原语模板与中英文规则说明）+ 31 条 `artIgnoreKeys`。前端 UI、构建器与校验模块统一查表（源码入口在 `packages/data/src/shared/dictionary/icon-effects.ts`）。
- `glyph-map.json`（**表 B**）：1,268 条构建期印刷哈希归类表（`glyph → 表 A 语义 key | art_ignore`，未审项为 0），由 `glyph-overrides.json` 与 `node tools/pipeline/scripts/build-glyph-map.mjs` 生成并由 `pnpm lint` 校验引用完整性（源码入口在 `packages/data/src/shared/dictionary/glyph-map.ts`）。

## 过渡期保留与历史文件

- `icon-dictionary-v1.8.json`（983 条）与 `print-icon-additions.json`（265 条）：v1 原始快照与补充映射，供过渡期 `loadIconDictionary()` 与 Stage 5 切换前对照使用，计划在 Stage 5 发布层切换完成后退场。
- `icon-semantics-v1.json`：过渡期派生文件，由 `pnpm lint` 校验同步（旧 `print-icon-index.json` 已随 Stage 4G 退役）。
- `print-icon-additions-CHANGELOG.md`：补充映射批次说明。
- `start_locations_by_placement.csv`：历史归档依据（已在 Stage 3 清零混聚，计划随 Stage 5 一并移除）。
- 历史 `icon-dictionary-v1.1`–`v1.8-CHANGELOG.md` 已归档至 `docs/archive/dictionary/`；重复的 `icon-dictionary-v1.8.csv` 已移除。

`confirmed` 与 `confirmed_rulebook` 可以用来命名。`needs_review`、`unsure`、`unreviewed` 保持未验证占位（R-048）。Zod schema 与注册表模块位于 `packages/data/src/shared/dictionary/`。
