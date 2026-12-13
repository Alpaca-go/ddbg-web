# tools/pipeline

印刷导出、卡图生成、数据归一和仓库检查工具。**可运行入口**放 `scripts/`，一次性历史脚本放 `archive/`，不要按日期继续往 `scripts/` 里堆文件。

## 目录

| 路径                     | 用途                                                    | 进 CI |
| ------------------------ | ------------------------------------------------------- | ----- |
| `scripts/`               | 可运行入口（build／export／check／normalize／package）  | 部分  |
| `scripts/lib/`           | 共享辅助函数                                            | 是    |
| `scripts/import/`        | 从旧仓库或提取结果导入的一次性脚本                      | 否    |
| `archive/<YYYY-MM>/`     | 已执行、不可重放的历史脚本；只作证据保留                | 否    |
| `save-profile.config.ts` | 把 `scripts/quest-save-profile.ts` 编译成 Node 性能探针 | 否    |
| `extract-print/`         | 从印刷 PDF／图片提取原始 JSON 的离线工具                | 否    |
| `print-card-art/`        | 卡图批处理与 Python 测试                                | 是    |

## 存档性能探针

在仓库根目录运行以下命令。默认测量网页使用的 v2 紧凑存档，每组预热一次再采样三次。

```sh
pnpm --filter @ddbg/web exec vite build --config ../../tools/pipeline/save-profile.config.ts --configLoader runner
node .cache/quest-save-profile/profile.mjs
```

设置 `DDBG_PROFILE_V1=1` 可对照完整快照。设置 `DDBG_PROFILE_MAX_LOG=1` 另测 5000 和 10000 条命令。扩展日志以合法 ping 补足长度，只衡量日志处理开销。跨幕实战回放见 `packages/engine/tests/cove/campaign-replay.test.ts`。

## 交付相关入口（不可随意改名／移动）

| 入口                                         | 被谁调用                                        |
| -------------------------------------------- | ----------------------------------------------- |
| `scripts/check-package-structure.mjs`        | 根 `pnpm lint`                                  |
| `scripts/check-doc-links.mjs`                | 根 `pnpm lint`                                  |
| `scripts/build-print-icon-index.mjs --check` | 根 `pnpm lint`                                  |
| `scripts/build-icon-semantics.mjs --check`   | 根 `pnpm lint`                                  |
| `scripts/package-web.mjs`                    | 根 `pnpm package:web`                           |
| `print-card-art/`                            | `.github/workflows/ci.yml`（Python 测试与依赖） |
| `scripts/normalize.mjs`                      | 重建 `packages/data/normalized/**`              |

## 命名规则

- 可运行脚本：`<verb>-<domain>[-<object>][-<variant>].mjs`，verb 取 `build`、`export`、`check`、`import`、`audit`、`normalize`、`package`。
- 文件名不带日期；日期属于归档目录名或文档名。
- 同模板的 `export-print-*.mjs` 保持一项一个入口，新增前先看能否复用 `export-print-all.mjs`。
- 一次性脚本移入 `archive/<YYYY-MM>/` 后，在脚本头或本文件标注“不可重放”，并同步更新引用它的历史文档。

## 常用命令

```bash
node tools/pipeline/scripts/normalize.mjs          # 重建归一化数据
node tools/pipeline/scripts/export-print-all.mjs   # 导出印刷资源
node tools/pipeline/scripts/check-print-art-map-refs.mjs
```

卡图与词典脚本依赖本地私有缓存（`.cache/`），缓存不入库。
