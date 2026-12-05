# scripts/import

从旧仓库或 CE 提取结果导入的**一次性脚本**，不参与 lint、CI 或常规构建。

- `import-{cove,weald,musketeer}-extract-from-ce.mjs`：把本机 CE 资产中已核对的提取结果写入 `packages/data/extract/extension/<pack>/`。
- 依赖本机 `ddbg-print`、`/tmp/ddb-ref` 或 CE 资产目录；机器不同会直接失败，这是预期行为。
- 运行前先确认对应的 `extract-print/scripts/extract_*_extension.py` 已生成输入；不要在没有本机资料时改写成“可在 CI 跑”的脚本。
- 新的一次性导入脚本放这里，并在 `tools/pipeline/README.md` 的目录表下保持登记。
