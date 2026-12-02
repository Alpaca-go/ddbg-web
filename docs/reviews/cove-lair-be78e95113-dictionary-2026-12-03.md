# Cove 巢穴房 `be78e95113` 词典与任务底栏 counts（2026-12-03）

**状态**：审阅稿；**先不合入** `origin/cove` 或 `origin/main`。

## 依据

- Kyries 2026-12-03（Asia/Shanghai）在「Cove 扩展」群点名：Cove 印刷 hash `be78e95113` 为巢穴房（lair room），出现于任务 **p002、p004、p006、p007、p010、p011、p012**（2026-11-29 批次已确认语义，此前因无独立 Lair Room `room_type` 词条而未入 counts）。
- **R-111**：核心任务分布 `{icon:5281dfacce}`→kind **lair**（本刀不把 `5281dfacce` 改为 confirmed `room_type`）。
- **R-249**：Weald `{icon:1154a8a4d4}`→kind **lair**（本刀不并入 Weald 指纹）。
- 对照 Weald `WEALD_QUEST_TOKEN_HASH` + `parseWealdQuestDistributionLines` 写法，在 Cove 侧以 `printSourceIcon("…quest:cove:p002:front:8")` 登记同一 kind。

## 本刀改动

1. `print-icon-additions.json` rank **1232**：**Lair Room／巢穴房**，`be78e95113` 独立词条（非陷阱语义；不拷贝 `2140042d06`）。
2. `COVE_QUEST_TOKEN_HASH` 增加 `lair` 映射；`parseCoveQuestDistributionLines` 自然计入底栏 counts。
3. 重建 `quest_cards.json`、`quest_cards_higher.json`（受影响卡的 `distribution.counts` 含 `lair`，底栏合计与印刷角标一致）。

## 故意未做

- 不叠 PR #868／#873；不改出征／R-046 开图逻辑本身。
- 不动 `584507e207`、`afe6664db9`、`e473d2b695`；不把 `5281dfacce`／`1154a8a4d4` 升格为 confirmed `room_type`。
- 不改 `docs/rulings.md`、不新增 R 编号落盘。
- 不翻 `geometryVerified`／`usable`／`runtimeReady`；不开放 II/III 出征、Warrens、PvP 等。

## 验证

- `pnpm --filter @ddbg/data test`（Cove quest build 用例 + 词典 semantics）。
- `node tools/pipeline/scripts/build-print-icon-index.mjs --check`
- `node tools/pipeline/scripts/build-icon-semantics.mjs --check`

## 待确认

- v1.8 player_aid 仍无已确认 **Lair Room** 模板图；本词条以任务分布语义入典，未来若 player_aid 确认独立模板，是否补 `rulebook_refs` 交叉引用（不影响 keep-hash）。
