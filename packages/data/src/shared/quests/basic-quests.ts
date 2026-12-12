import {
  coreFirstQuestDefinitions,
  coreLaterQuestDefinitions,
} from "../../core/quests/quest-definitions";
import {
  wealdHigherQuestDefinitions,
  wealdLevelOneQuestDefinitions,
} from "../../weald/quests/quest-definitions";
import { warrensQuestDefinitions } from "../../warrens/quests/quest-definitions";
import warrensQuestCards from "../../../normalized/extension/warrens/quest_cards.json";
import warrensHigherQuestCards from "../../../normalized/extension/warrens/higher_quests.json";
import { coveQuestDefinitions } from "../../cove/quests/quest-definitions";
import { COVE_QUEST_HIGHER_IDS } from "../../cove/quests/higher-quests";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";
import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";
import wealdHigherQuestCards from "../../../normalized/extension/weald/higher_quests.json";
import {
  randomNonObjectiveRoomKinds,
  roomDistributionSchema,
  roomDistributionTokenTotal,
  type RoomDistribution,
} from "./dungeon-layout";
import { cardContentPack, packEnabled, type ContentPackId } from "../content-packs";
import type { QuestExpeditionRegion } from "./quest-map-pairing";
import { QUEST_FRONT } from "../../core/quests/quest-cards";
import { WEALD_QUEST_FRONT } from "../../weald/quests/quest-cards";
import { ringleadersQuest } from "../../warrens/quests/p006-ringleaders";
import { carrionInfestationQuest } from "../../warrens/quests/p007-carrion-infestation";
import { baitThemOutQuest } from "../../warrens/quests/p008-bait-them-out";
import { aNewBreedQuest } from "../../warrens/quests/p010-a-new-breed";
import { mappingTheSewersQuest } from "../../warrens/quests/p009-mapping-the-sewers";

export type QuestXpKind =
  | "all"
  | "treasure"
  | "lair"
  | "gold"
  | "objective"
  | "curio"
  | "dark"
  | "camp"
  | "flat"
  | "broughtBack"
  | "returnedTrinkets";

/** 卡面「1 XP / Necrotic Fungus brought back」计数对象（非清房）。 */
export type QuestBroughtBackSubject = "necroticFungus";

export type QuestPrintedXpCapOptions = {
  /** brought back 数量；`xpKind: broughtBack` 时必填。 */
  readonly broughtBackCount?: number;
};

/** 遗迹任务默认出征地点；单任务以 `expeditionRegion` 为准。 */
export const basicQuestExpeditionRegion: QuestExpeditionRegion = "ruins";

export function asQuestMapPairingQuest(quest: (typeof basicQuests)[number]) {
  return {
    id: quest.id,
    distribution: quest.distribution,
    expeditionRegion: quest.expeditionRegion,
  };
}

/** 官方QUEST：已核对可出征任务；name 沿用界面与旧存档中的显示名称。 */
const questDefinitions = [
  ...coreFirstQuestDefinitions,
  ...wealdLevelOneQuestDefinitions,
  ...coveQuestDefinitions,
  ...coreLaterQuestDefinitions,
  ...wealdHigherQuestDefinitions,
  ...warrensQuestDefinitions,
] as const;

const printedQuestCards = new Map(
  [
    ...coreQuestCards.cards,
    ...coveQuestCards.cards,
    ...coveQuestHigherCards.cards,
    ...wealdQuestCards.cards,
    ...wealdHigherQuestCards.cards,
    ...warrensQuestCards.cards,
    ...warrensHigherQuestCards.cards,
  ].map((card) => [card.id, card] as const),
);

export const basicQuests = questDefinitions.map((quest) => {
  const card = printedQuestCards.get(quest.id);
  if (
    !card ||
    (card.level !== quest.level &&
      !(card.level === null && "bossQuest" in quest && quest.bossQuest))
  )
    throw new Error(`${quest.id} 任务目录缺印刷卡或等级不一致`);
  if (quest.expeditionRegion === "warrens" && quest.level === 1) {
    const parsed = roomDistributionSchema.safeParse(
      "distribution" in card ? card.distribution : undefined,
    );
    if (
      !parsed.success ||
      parsed.data.questId !== quest.id ||
      parsed.data.randomizeNonObjective !== quest.distribution.randomizeNonObjective ||
      !matchesQuestCounts(parsed.data.counts, quest.distribution.counts)
    )
      throw new Error(`${quest.id} 的出征定义与发布任务的房间分布不一致`);
  }
  // 核心任务的分布来源只登记印刷定位；R/Q、图样哈希与审阅日期留在裁定和审阅文档。
  const corePage = /^quest:p(\d{3})$/.exec(quest.id)?.[1];
  if (corePage && quest.distribution.source !== `${QUEST_FRONT} p${Number(corePage)}`)
    throw new Error(`${quest.id} 任务分布来源不是印刷定位`);
  const wealdPage = /^quest:weald:p(\d{3})$/.exec(quest.id)?.[1];
  if (wealdPage && quest.distribution.source !== `${WEALD_QUEST_FRONT} p${Number(wealdPage)}`)
    throw new Error(`${quest.id} 任务分布来源不是印刷定位`);
  return { ...quest, printedName: card.name, restPoints: card.restPoints };
});

export function warrensLevelOneQuestAwaitingReview(questId: string): boolean {
  return warrensQuestCards.cards.some(
    (card) => card.id === questId && card.pendingConfirmation.length > 0,
  );
}

export type BasicQuestId = (typeof basicQuests)[number]["id"];
export type CampaignLevel = 1 | 2 | 3;

/** 战役「抽 2 选 1」普通出征池；不含 Boss 任务卡与未开放地点战役。 */
export function questsForCampaignLevel(level: CampaignLevel) {
  return basicQuests.filter(
    (q) =>
      q.level === level &&
      !("bossQuest" in q && q.bossQuest) &&
      q.expeditionRegion !== "weald" &&
      q.expeditionRegion !== "cove" &&
      q.expeditionRegion !== "warrens",
  );
}

/** 按战役内容包过滤已登记任务（W-02；与 `sourcesForContentPacks` 同一 packEnabled 语义）。 */
export function questsForContentPacks(level: CampaignLevel, packs?: readonly ContentPackId[]) {
  return questsForCampaignLevel(level).filter((q) => packEnabled(packs, cardContentPack(q)));
}

export function basicQuestEnabledForContentPacks(
  questId: string,
  packs?: readonly ContentPackId[],
): boolean {
  const quest = basicQuests.find((q) => q.id === questId);
  if (!quest) return false;
  return packEnabled(packs, cardContentPack(quest));
}

/** 两张牌的初版牌序保留给已保存的战役。 */
const EARLY_WARRENS_LEVEL_ONE_QUEST_IDS = ["quest:warrens:p001", "quest:warrens:p002"] as const;

const FAMILY_TRINKETS_WARRENS_LEVEL_ONE_QUEST_IDS = [
  ...EARLY_WARRENS_LEVEL_ONE_QUEST_IDS,
  "quest:warrens:p003",
] as const;

export const CURRENT_WARRENS_LEVEL_ONE_QUESTS = "worm-squash" as const;
export const CURRENT_WARRENS_LEVEL_TWO_QUESTS = "a-new-breed-v1" as const;
export const WARRENS_LEVEL_THREE_QUEST_VERSIONS = [
  "deep-in-the-warrens-v1",
  "alpha-swine-v1",
] as const;
export const WARRENS_LEVEL_THREE_QUEST_VERSIONS = [
  "deep-in-the-warrens-v1",
  "alpha-swine-v1",
  "foul-arsenal-v1",
] as const;
export const WARRENS_LEVEL_THREE_QUEST_VERSIONS = [
  "deep-in-the-warrens-v1",
  "alpha-swine-v1",
  "foul-arsenal-v1",
  "infighting-v1",
] as const;
export const WARRENS_LEVEL_THREE_QUEST_VERSIONS = [
  "deep-in-the-warrens-v1",
  "alpha-swine-v1",
  "foul-arsenal-v1",
  "infighting-v1",
  "drums-of-doom-v1",
] as const;
export const CURRENT_WARRENS_LEVEL_THREE_QUESTS = "drums-of-doom-v1" as const;
export type WarrensLevelThreeQuestVersion = (typeof WARRENS_LEVEL_THREE_QUEST_VERSIONS)[number];
const levelThreeWarrensQuestIds = [
  "quest:warrens:p011",
  "quest:warrens:p012",
  "quest:warrens:p013",
  "quest:warrens:p014",
  "quest:warrens:p015",
] as const;

export function formalWarrensLevelThreeQuestIds(version?: WarrensLevelThreeQuestVersion) {
  const index = version === undefined ? -1 : WARRENS_LEVEL_THREE_QUEST_VERSIONS.indexOf(version);
  return levelThreeWarrensQuestIds.slice(0, index + 1);
}
export type WarrensLevelTwoQuestVersion =
  | true
  | "ringleaders-v1"
  | "carrion-infestation-v1"
  | "bait-them-out-v1"
  | typeof CURRENT_WARRENS_LEVEL_TWO_QUESTS;

export function formalWarrensLevelTwoQuestIds(version?: WarrensLevelTwoQuestVersion) {
  if (version === CURRENT_WARRENS_LEVEL_TWO_QUESTS)
    return [
      mappingTheSewersQuest.id,
      ringleadersQuest.id,
      carrionInfestationQuest.id,
      baitThemOutQuest.id,
      aNewBreedQuest.id,
    ];
  if (version === "bait-them-out-v1")
    return [
      mappingTheSewersQuest.id,
      ringleadersQuest.id,
      carrionInfestationQuest.id,
      baitThemOutQuest.id,
    ];
  if (version === "carrion-infestation-v1")
    return [mappingTheSewersQuest.id, ringleadersQuest.id, carrionInfestationQuest.id];
  if (version === "ringleaders-v1") return [mappingTheSewersQuest.id, ringleadersQuest.id];
  return version === true ? [mappingTheSewersQuest.id] : [];
}
export type WarrensLevelOneQuestVersion =
  true | "family-trinkets" | "disarm-them" | typeof CURRENT_WARRENS_LEVEL_ONE_QUESTS;

const DISARM_THEM_WARRENS_LEVEL_ONE_QUEST_IDS = [
  ...FAMILY_TRINKETS_WARRENS_LEVEL_ONE_QUEST_IDS,
  "quest:warrens:p005",
] as const;

export const FORMAL_WARRENS_LEVEL_ONE_QUEST_IDS = [
  ...DISARM_THEM_WARRENS_LEVEL_ONE_QUEST_IDS,
  "quest:warrens:p004",
] as const;

export function formalWarrensLevelOneQuestIds(
  version: WarrensLevelOneQuestVersion | undefined,
): readonly (typeof FORMAL_WARRENS_LEVEL_ONE_QUEST_IDS)[number][] {
  if (version === true) return EARLY_WARRENS_LEVEL_ONE_QUEST_IDS;
  if (version === "family-trinkets") return FAMILY_TRINKETS_WARRENS_LEVEL_ONE_QUEST_IDS;
  if (version === "disarm-them") return DISARM_THEM_WARRENS_LEVEL_ONE_QUEST_IDS;
  return version === CURRENT_WARRENS_LEVEL_ONE_QUESTS ? FORMAL_WARRENS_LEVEL_ONE_QUEST_IDS : [];
}

/** 沙盒仍可使用五张 I 级任务。 */
export const SANDBOX_WARRENS_EMBARK_QUEST_IDS = [
  ...FAMILY_TRINKETS_WARRENS_LEVEL_ONE_QUEST_IDS,
  "quest:warrens:p004",
  "quest:warrens:p005",
] as const;
export type SandboxWarrensEmbarkQuestId = (typeof SANDBOX_WARRENS_EMBARK_QUEST_IDS)[number];

export function isSandboxWarrensEmbarkQuest(
  questId: string,
): questId is SandboxWarrensEmbarkQuestId {
  return (SANDBOX_WARRENS_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

export const SANDBOX_WEALD_EMBARK_QUEST_IDS = [
  "quest:weald:p001",
  "quest:weald:p002",
  "quest:weald:p003",
  "quest:weald:p004",
  "quest:weald:p005",
] as const;
export type SandboxWealdEmbarkQuestId = (typeof SANDBOX_WEALD_EMBARK_QUEST_IDS)[number];

export function isSandboxWealdEmbarkQuest(questId: string): questId is SandboxWealdEmbarkQuestId {
  return (SANDBOX_WEALD_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

/** II／III 正式生产路径（`wealdHigherQuestOffers: "tasks-v1"`）。 */
export const FORMAL_WEALD_HIGHER_TASK_QUEST_IDS = [
  "quest:weald:p006",
  "quest:weald:p007",
  "quest:weald:p008",
  "quest:weald:p009",
  "quest:weald:p010",
  "quest:weald:p011",
  "quest:weald:p012",
  "quest:weald:p013",
  "quest:weald:p014",
  "quest:weald:p015",
] as const;

/** 沙盒 / 调试出征：I 级普通任务 + 已接通的 Boss 任务卡；不含未开放 Weald 地点。 */
export function sandboxEmbarkQuests() {
  return basicQuests.filter(
    (q) =>
      (q.level === 1 &&
        q.expeditionRegion !== "weald" &&
        q.expeditionRegion !== "cove" &&
        q.expeditionRegion !== "warrens") ||
      ("bossQuest" in q && q.bossQuest),
  );
}

/** 按内容包追加已接线沙盒地点任务（须含对应扩展包）。 */
export function sandboxEmbarkQuestsForPacks(packs?: readonly ContentPackId[]) {
  const base = sandboxEmbarkQuests();
  const extra = basicQuests.filter(
    (q) =>
      (packs?.includes("weald") === true && isSandboxWealdEmbarkQuest(q.id)) ||
      (packs?.includes("cove") === true &&
        (isSandboxCoveEmbarkQuest(q.id) || isFormalCoveHigherTaskQuest(q.id))) ||
      (packs?.includes("warrens") === true && isSandboxWarrensEmbarkQuest(q.id)),
  );
  return [...base, ...extra];
}

/** 任务卡印刷 XP 上限；Boss 定额 `flatXp`。 */
export function questPrintedXpCap(
  quest: (typeof basicQuests)[number],
  options?: QuestPrintedXpCapOptions,
): number {
  if (quest.xpKind === "flat") return quest.flatXp;
  if (quest.xpKind === "returnedTrinkets") return quest.maxReturnedTrinkets;
  if (quest.xpKind === "gold" || quest.xpKind === "camp") return 3;
  if (quest.xpKind === "broughtBack") {
    const count = options?.broughtBackCount;
    if (count === undefined) {
      throw new Error(
        `${quest.id}：questPrintedXpCap 需要 broughtBackCount（1 XP / Necrotic Fungus brought back）`,
      );
    }
    return Math.min(3, count * quest.roomsPerXp);
  }
  const roomQuest = quest as Extract<(typeof basicQuests)[number], { maxRooms: number }>;
  return Math.min(3, roomQuest.maxRooms / roomQuest.roomsPerXp);
}

export function readBasicQuest(input: unknown) {
  const parsed = roomDistributionSchema.safeParse(input);
  if (!parsed.success) return null;
  const quest = basicQuests.find((q) => q.id === parsed.data.questId);
  if (!quest || !storedDistributionMatchesQuest(parsed.data, quest.distribution)) return null;
  return quest;
}

/** 出征后 state 存展开 counts；模板 JSON 可含 randomizeNonObjective。 */
export function storedDistributionMatchesQuest(
  stored: RoomDistribution,
  template: RoomDistribution,
) {
  if (stored.questId !== template.questId) return false;
  if (!template.randomizeNonObjective) return matchesQuestCounts(stored.counts, template.counts);
  const fixed = template.counts;
  for (const f of fixed) {
    const row = stored.counts.find((c) => c.kind === f.kind);
    if (!row || row.count !== f.count) return false;
  }
  const fixedKinds = new Set(fixed.map((c) => c.kind));
  const randomRows = stored.counts.filter((c) => !fixedKinds.has(c.kind));
  const randomTotal = randomRows.reduce((n, c) => n + c.count, 0);
  if (randomTotal !== template.randomizeNonObjective) return false;
  const allowed =
    template.questId === "quest:weald:p008"
      ? ["empty", "dark", "curio", "treasure", "trap"]
      : randomNonObjectiveRoomKinds;
  if (
    randomRows.some(
      (c) => !allowed.includes(c.kind) || (template.questId === "quest:weald:p008" && c.count > 3),
    )
  )
    return false;
  return roomDistributionTokenTotal(stored) === roomDistributionTokenTotal(template);
}
export function matchesQuestCounts(
  actual: readonly { kind: string; count: number }[],
  expected: readonly { kind: string; count: number }[],
) {
  return (
    actual.length === expected.length &&
    expected.every((e) => actual.some((a) => a.kind === e.kind && a.count === e.count))
  );
}

/** I ����ʽ����·��������p001�Cp005����ѡ Cove ��������ׯ I �����Ծ� `questsForCampaignLevel` �ų� Cove�� */
export const SANDBOX_COVE_EMBARK_QUEST_IDS = [
  "quest:cove:p001",
  "quest:cove:p002",
  "quest:cove:p003",
  "quest:cove:p004",
  "quest:cove:p005",
] as const;
export type SandboxCoveEmbarkQuestId = (typeof SANDBOX_COVE_EMBARK_QUEST_IDS)[number];

export function isSandboxCoveEmbarkQuest(questId: string): questId is SandboxCoveEmbarkQuestId {
  return (SANDBOX_COVE_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}

/** II��III ��ʽ����·������ѡ Cove ������ׯ II/III ����ɳ���б����� SPECIAL ����ʱ���� */
export const FORMAL_COVE_HIGHER_TASK_QUEST_IDS = [
  "quest:cove:p006",
  "quest:cove:p007",
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p010",
  "quest:cove:p011",
  "quest:cove:p012",
  "quest:cove:p013",
  "quest:cove:p014",
  "quest:cove:p015",
] as const;
export type FormalCoveHigherTaskQuestId = (typeof FORMAL_COVE_HIGHER_TASK_QUEST_IDS)[number];

export function isFormalCoveHigherTaskQuest(
  questId: string,
): questId is FormalCoveHigherTaskQuestId {
  return (FORMAL_COVE_HIGHER_TASK_QUEST_IDS as readonly string[]).includes(questId);
}

/** Cove II/III ӡˢĿ¼���� ID��p006�Cp015����Stygian ��ʽ�����ż���#882���� */
export const FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS = COVE_QUEST_HIGHER_IDS;
export type FormalCoveHigherEmbarkQuestId = (typeof FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS)[number];

export function isFormalCoveHigherEmbarkQuest(
  questId: string,
): questId is FormalCoveHigherEmbarkQuestId {
  return (FORMAL_COVE_HIGHER_EMBARK_QUEST_IDS as readonly string[]).includes(questId);
}
