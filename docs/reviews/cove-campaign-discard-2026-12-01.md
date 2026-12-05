# Cove 战役 I→II 任务弃置审阅

状态：**2026-12-01 独立刀**（基线 `origin/cove`，不对齐 main、不叠 #867–#870）。

## 缺口与修复

`advanceCampaignLevel`（`hamlet-campaign.ts`）在 I→II 沙盒预览时，已通过 `remainingWealdQuestIdsForCampaignDiscard` 将未弃置的 Weald I 级任务并入 `discardedQuests`；勾选 Cove 包时村庄多地分堆已可抽 Cove I 级（`hamlet-location-quest-draw.ts`），但升幕预览未对等弃置 Cove I 级，导致 p001–p005 可能仍留在可抽池。

本刀新增 `remainingCoveQuestIdsForCampaignDiscard`（与 Weald 同形：经 `questIdsForLocationDeck("cove", …)` 过滤已弃置），并在 `advanceCampaignLevel` 的 Weald 循环之后调用。未选 `cove` 包时 `questIdsForLocationDeck` 返回空数组，行为与改前一致。

## 范围边界

| 做                                                                                | 不做                                                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| I 级 Cove 五张（`SANDBOX_COVE_EMBARK_QUEST_IDS`）在勾选 Cove 包时随 I→II 并入弃置 | II/III Cove 任务、Boss 威胁池、正式升幕、Stygian、geometryVerified |
| 测试置于 `packages/engine/tests/cove/hamlet-campaign-discard.test.ts`             | 改 `hamlet.spec.ts`、Weald 源文件、全仓 Prettier                   |

## 行为表

| `contentPacks`            | I→II 后 `discardedQuests` 含 Cove I |
| ------------------------- | ----------------------------------- |
| `core`                    | 否                                  |
| `core` + `cove`           | 是（p001–p005）                     |
| `core` + `weald`          | 否（Weald 仍按原逻辑）              |
| `core` + `weald` + `cove` | 是（Weald + Cove I 均弃置）         |

## 验证

```bash
pnpm exec vitest run packages/engine/tests/cove/hamlet-campaign-discard.test.ts
pnpm exec tsc -p packages/data --noEmit
```

报告须记录上述命令退出码；`packages/engine` 的 tsc 若仅报基线 `mechanics.test.ts` 既有问题，标注与本刀无关。
