# Cove 07 夹 t62u（17 枚）named `merged_into` 审阅

状态：**2026-12-03 词典刀**（基线 `origin/cove` @ `b523cfaf`）。**先不合入** `origin/cove` 与 `origin/main`；不叠 #867–#886、#873、#883、#884。

依据：Kyries 2026-12-03 10:58（Asia/Shanghai）原话「07 用 named merged_into 的方式」。取代 t62u 入库时的旧决定（只拷 key、不写 `merged_into`、点名 hash 只作模板）。清单对照：`LANDING-t62u-slim-17.json`（附件，仅作枚举与模板 hash 核对）。

## 改动范围

| 范围                                           | 处理                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| `print-icon-additions.json` rank **1212–1228** | 15 枚补 `merged_into=` notes；**F56** 改 `key=wound`；**E44** 不变 |
| `icon-semantics-v1.json`                       | 仅 **F56** alias 从 `life` 迁至 `wound`（与词典 key 对齐）         |
| `print-icon-index.json`                        | 仅 **F56** 标签从 `life` 迁至 `wound`                              |
| 执行层 / raw / normalized / #876               | **未改**                                                           |
| `docs/rulings.md`                              | **未改**                                                           |
| 02 夹待决（F6/F26/F13/F35/F50 等）             | **未动**                                                           |

## 口径

- **copy-key keep-hash**：保留各自 `iconId`；`key` 与 rank 不变（F56 例外）；`notes` 写 `merged_into=<Kyries 点名目标>`；不指纹合并、不替换 hash。
- **E44** `d6782c39ad`：维持独立 `life` 词条，无并目标，无 `merged_into`。
- **F56** `8af845ad07`：伤口；左侧「10」表示造成 10 点 wound token（运行时 #876 不写，仅词典）。`merged_into=163b31751a`（Core p.27 / player aid Wound）；与既有 Cove `4d5b975539→163b31751a` 同目标，未改 `4d5b975539` 行。

## 验证

```bash
pnpm vitest packages/data/tests/shared/dictionary/cove-t62u-merged-into-2026-12-03.test.ts
pnpm vitest packages/data/tests/shared/dictionary/semantics.test.ts
```

（PR 说明记录实际退出码。）
