# 图标语义与印刷哈希词典

本目录存放全仓共用的**语义与效果解释表（表 A）**及**构建期印刷哈希归类表（表 B）**，不含图片。

## 现行双层表

- `icon-effects.json`（**表 A**）：66 条正式核心游戏语义与效果定义（含 6 类角色、引擎原语模板与中英文规则说明）+ 31 条 `artIgnoreKeys`。前端 UI、构建器与校验模块统一查表（源码入口在 `packages/data/src/shared/dictionary/icon-effects.ts`）。
- `glyph-map.json`（**表 B**）：1,268 条构建期印刷哈希归类表（`glyph → 表 A 语义 key | art_ignore`，未审项为 0）。表 B 为构建期独立唯一真源，由 `node tools/pipeline/scripts/build-glyph-map.mjs --check` 在 `pnpm lint` 中强制校验其 schema、唯一哈希、表 A 引用完整性与格式（源码入口在 `packages/data/src/shared/dictionary/glyph-map.ts`）。

## 已退役与归档文件

- 旧 v1.8 词典（`icon-dictionary-v1.8.json`、`icon-dictionary-v1.8.csv`）、补充映射（`print-icon-additions.json`）、过渡语义目录（`icon-semantics-v1.json`）、旧印刷索引（`print-icon-index.json`）及 `start_locations_by_placement.csv` 已于 Stage 4G / Stage 5B 正式退役并删除。
- 历史变更说明（`icon-dictionary-v1.1`–`v1.8-CHANGELOG.md`、`print-icon-additions-CHANGELOG.md`）与 Stage 3/4 人工覆盖记录（`glyph-overrides.json`）已归档至 `docs/archive/dictionary/`，仅供追溯。

`confirmed` 与 `confirmed_rulebook` 可以用来命名；未收录的印刷哈希按 R-048 保持未验证占位。Zod schema 与注册表模块位于 `packages/data/src/shared/dictionary/`。
