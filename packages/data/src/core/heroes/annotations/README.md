# 英雄技能注解层（hero-annotations）

`packages/data/normalized/corebox/hero_skill.json` 的逐卡审校层。
`build.ts` 先按 canonical ID 归一技能卡，再由 [index.ts](./index.ts) 的模块依次叠加数据与补丁。

18 名英雄一律按核心内容（R-200），因此全部数据都在 `normalized/corebox/`，
ID 里的 pack 段只用于归类；**不要按包拆出去**。

## 目标模式（2026-11-25 起）

一个英雄 = 一个 `hNN-*.ts` = 一个模块导出 `hNN`：

```ts
const entries: HeroAnnotationEntries = {
  status: [...],
  range: [...],
  directAttack: [...],
  // 只写该英雄实际有的表
};

const fixes: readonly SkillCorrection[] = [
  {
    id: "hero_skill:<pack>:hNN:pNNN",
    name: "...",
    page: 1,
    level: 1,
    expectedEffects: ["..."],
    expectedStats: null,
    effects: [["..."]],
  },
];

export const hNN = defineHeroModule({ id: "hNN", hero: "...", entries, fixes });
```

统一约定：

- 文件依次写 imports、注解数据表与 `entries`、逐卡修正表 `fixes`，最后导出 `hNN`。数据表由 `entries` 汇总。
- **所有 entry / fix 的 ID 都是 canonical ID**：`hero_skill:<pack>:hNN:pNNN`。
  不再从 ID 尾巴读页码；需要页码时用 `card.pages[0]` 或 `printedPageOf(id)`。
- **一个 fix runner**：[patch-helpers.ts](./patch-helpers.ts) 的 `applyCardFixes`。
  它检查每个 key 唯一命中一张卡，并断言英雄与验证状态；元数据断言用 `assertCardMeta`。
- 所有模块都声明 `id / hero / entries / fixes`。纯数据模块写 `fixes: null`，由构造器提供 no-op `apply`；
  有修正的模块用同名 `fixes` 函数返回以 canonical ID 为键的表。
- `TARGET_COUNTS` / `EFFECT_KINDS` 已拆进各英雄的 `entries.targetCount` / `entries.effectKind`。
- 逐卡手工规则集中在所属英雄模块。已迁移直攻在 `entries.directAttack` 按 canonical ID 和技能名逐卡登记，优先在条目内写清姿态、射程和数值。构建阶段由直攻条目生成旧目录的 `targetCount` 和 `effectKind` 输入，并从已核准效果注解生成命中状态、条件伤害和自身位移。
- 状态行用 `entries.status` 的 `lineIndex` 与 `effectSegments` 定位。段位从 0 开始，文字也占一段，每个段位对应同顺序的 `effects`。构建器用 `scope`、`kind`、`amount` 和 `duration` 生成印刷核对内容。混合行的 `printTemplate` 用 `{effectN}` 引用状态，修正后的段位用 `afterPrintFixes` 标明。位置核准可直接使用既有语义，图样无需加入全局词典。 [内容录入流程](../../../../../../docs/plans/content-icon-semantic-workflow.md)
- 高等级注解和逐卡修正可从该条的 `annotation_status_effects` 生成核对文字。高等级注解用 `{effectN}`，逐卡修正可用 `{amountN}` 和 `{durationN}` 引用数值。原印刷值与核准值有差异时，原样记录印刷证据。印刷行内的图标修正按行、段、核准语义定位。
- 治疗与减压、增益与防护分别登记在 `entries.healSupport`、`entries.buffGuard`。构建器核对全套效果行，并生成旧目录所需的目标数和主效果。旧版 Self 目标字段及目标栏的有无按原目录生成，供存档严格回放。已迁移卡的 `targetCount`、`effectKind` 由构建器统一维护。
- 无伤害的控制与减益逐卡登记在 `entries.control`。构建器核对姿态、射程、骰门槛和全部效果行，由已核状态和位移注解生成结算参数，同时生成旧目录的目标数。
- 特殊结算逐卡登记在 `entries.special`。构建器核对混阵营目标数、状态转移以及变身的正反面，保留旧目录字段供历史存档重放。

## 数据表与 applier 的对应

`entries` 的 key 与消费方一一对应：

| key            | 消费方                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `status`       | [status-effects.ts](./status-effects.ts)                                                       |
| `range`        | [ranges.ts](./ranges.ts)                                                                       |
| `self`         | [self-effects.ts](./self-effects.ts)                                                           |
| `targetStress` | [target-stress.ts](./target-stress.ts)                                                         |
| `removal`      | [removal.ts](./removal.ts)                                                                     |
| `targetCount`  | [target-counts.ts](./target-counts.ts)                                                         |
| `support`      | [support-effects.ts](./support-effects.ts)                                                     |
| `layout`       | [layout.ts](./layout.ts)                                                                       |
| `directAttack` | [../hero-direct-attacks.build.ts](../hero-direct-attacks.build.ts)                             |
| `control`      | [../hero-control.build.ts](../hero-control.build.ts)                                           |
| `damage`       | [damage.ts](./damage.ts)                                                                       |
| `special`      | [../hero-special.build.ts](../hero-special.build.ts)、[rallying-flare.ts](./rallying-flare.ts) |
| `bounty`       | [bounty-statuses.ts](./bounty-statuses.ts)                                                     |
| `shuffle`      | [text-rules.ts](./text-rules.ts)                                                               |
| `ignores`      | [text-rules.ts](./text-rules.ts)                                                               |
| `higher`       | [../core-higher-skills.build.ts](../core-higher-skills.build.ts)                               |

`index.ts` 只做泛型聚合：`HERO_ANNOTATIONS` 是 18 个模块，`entriesOf(key)` 拼出各 applier 的输入。

## 逐卡修正表

- `expectedEffects` 和 `expectedStats` 保存修正前的效果行与 stats 行签名，比较时忽略空白。依赖印刷标签的记录同时声明 `expectedLabels`。
- `effects` 和 `stats` 按输出顺序列出文字和图标。效果行里的数字引用原效果行的索引，`stats: null` 清除旧 stats 行。
- 原行引用优先写行、段和核准语义（如 `{ line: "stats", segment: 0, expectKey: "range" }`）。共享处理器允许该语义已登记的印刷变体。要固定到一个印刷变体时再写 `variantRank`。`sourceIcon` 引用 [print-sources.ts](./print-sources.ts) 登记的来源卡和段位。`relabelAs` 覆盖取出的图标键。
- `numbers` 声明数字锚点的增删与重标。`annotations` 声明随修正写入的状态、射程等注解。省略的字段由原卡保留。

共享处理器在原逐卡修正阶段执行。修正表内每张卡只允许一条记录。

## 规则

- 旧字段仍写 `annotation_*`；A2 新增的文本/移除/目标规则直接写嵌套 `rules.*`
  （`rules.shuffle`、`rules.ignores`、`rules.removal`、`rules.targets`），引擎优先读 `rules`，
  文本解析作未注解卡的 fallback。
- 所有签名断言保留（`lineSignature`），不得放宽（R-048）。
- 评审注释（`R-xxx` / `Q-xxx`）随对应行保留。
- 只调整注解实现时，重建后的目录必须零 diff。词典迁移的目录差异限定在逐卡清单和该组新增的规则字段。

```powershell
$env:WRITE_NORMALIZED='1'
pnpm exec vitest run packages/data/tests/shared/normalize.build.test.ts
git diff --stat -- packages/data/normalized   # 单纯重构时必须为空
```
