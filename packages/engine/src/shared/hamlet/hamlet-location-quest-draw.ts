import { createRng } from "../core/rng";
import {
  FORMAL_COVE_HIGHER_TASK_QUEST_IDS,
  formalWarrensLevelOneQuestIds,
  type WarrensLevelOneQuestVersion,
  type WarrensLevelTwoQuestVersion,
  type WarrensLevelThreeQuestVersion,
  formalWarrensLevelTwoQuestIds,
  formalWarrensLevelThreeQuestIds,
  SANDBOX_COVE_EMBARK_QUEST_IDS,
  SANDBOX_WEALD_EMBARK_QUEST_IDS,
  type BasicQuestId,
  type CampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { questsForCampaignLevel, questsForContentPacks } from "./campaign-quest-pool";

export const HAMLET_LOCATION_QUEST_DECKS = ["ruins", "weald", "cove", "warrens"] as const;
export type HamletLocationQuestDeck = (typeof HAMLET_LOCATION_QUEST_DECKS)[number];

export const HAMLET_QUEST_DRAW_OPTION = {
  ruinsTwo: "hamlet-quest-draw:ruins-two",
  wealdTwo: "hamlet-quest-draw:weald-two",
  coveTwo: "hamlet-quest-draw:cove-two",
  warrensTwo: "hamlet-quest-draw:warrens-two",
  splitOneEach: "hamlet-quest-draw:split-one-each",
  splitRuinsCove: "hamlet-quest-draw:split-ruins-cove",
  splitWealdCove: "hamlet-quest-draw:split-weald-cove",
  splitRuinsWarrens: "hamlet-quest-draw:split-ruins-warrens",
  splitWealdWarrens: "hamlet-quest-draw:split-weald-warrens",
  splitCoveWarrens: "hamlet-quest-draw:split-cove-warrens",
} as const;

export type HamletQuestDrawOptionId =
  (typeof HAMLET_QUEST_DRAW_OPTION)[keyof typeof HAMLET_QUEST_DRAW_OPTION];

const DECK_TWO_OPTIONS: ReadonlyArray<{
  readonly deck: HamletLocationQuestDeck;
  readonly optionId: HamletQuestDrawOptionId;
  readonly label: string;
}> = [
  {
    deck: "ruins",
    optionId: HAMLET_QUEST_DRAW_OPTION.ruinsTwo,
    label: "遗迹：从遗迹任务堆抽 2 张",
  },
  {
    deck: "weald",
    optionId: HAMLET_QUEST_DRAW_OPTION.wealdTwo,
    label: "Weald：从 Weald 任务堆抽 2 张",
  },
  {
    deck: "cove",
    optionId: HAMLET_QUEST_DRAW_OPTION.coveTwo,
    label: "Cove：从 Cove 任务堆抽 2 张",
  },
  {
    deck: "warrens",
    optionId: HAMLET_QUEST_DRAW_OPTION.warrensTwo,
    label: "Warrens：从 Warrens 任务堆抽 2 张",
  },
];

const DECK_SPLIT_OPTIONS: ReadonlyArray<{
  readonly a: HamletLocationQuestDeck;
  readonly b: HamletLocationQuestDeck;
  readonly optionId: HamletQuestDrawOptionId;
  readonly label: string;
}> = [
  {
    a: "ruins",
    b: "weald",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitOneEach,
    label: "遗迹与 Weald：两地任务堆各抽 1 张",
  },
  {
    a: "ruins",
    b: "cove",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitRuinsCove,
    label: "遗迹与 Cove：两地任务堆各抽 1 张",
  },
  {
    a: "weald",
    b: "cove",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitWealdCove,
    label: "Weald 与 Cove：两地任务堆各抽 1 张",
  },
  {
    a: "ruins",
    b: "warrens",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitRuinsWarrens,
    label: "遗迹与 Warrens：两地任务堆各抽 1 张",
  },
  {
    a: "weald",
    b: "warrens",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitWealdWarrens,
    label: "Weald 与 Warrens：两地任务堆各抽 1 张",
  },
  {
    a: "cove",
    b: "warrens",
    optionId: HAMLET_QUEST_DRAW_OPTION.splitCoveWarrens,
    label: "Cove 与 Warrens：两地任务堆各抽 1 张",
  },
];

/** 已选且当前战役支持的扩展地点使用独立任务堆。 */
export function hamletExpansionLocationDrawEnabled(
  packs?: readonly ContentPackId[],
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
): boolean {
  return (
    packs?.includes("weald") === true ||
    packs?.includes("cove") === true ||
    (warrensLevelOneQuests !== undefined && packs?.includes("warrens") === true)
  );
}

/** @deprecated 名称沿用；语义同 `hamletExpansionLocationDrawEnabled`。 */
export function hamletWealdLocationDrawEnabled(packs?: readonly ContentPackId[]): boolean {
  return hamletExpansionLocationDrawEnabled(packs);
}

export function questIdsForLocationDeck(
  deck: HamletLocationQuestDeck,
  campaignLevel: CampaignLevel,
  contentPacks?: readonly ContentPackId[],
  higherQuests?: true | "tasks-v1",
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
  warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion,
): readonly BasicQuestId[] {
  if (deck === "ruins") {
    return questsForCampaignLevel(campaignLevel).map((q) => q.id);
  }
  if (deck === "cove") {
    if (!contentPacks?.includes("cove")) return [];
    if (campaignLevel === 2) return FORMAL_COVE_HIGHER_TASK_QUEST_IDS.slice(0, 5);
    if (campaignLevel === 3) return FORMAL_COVE_HIGHER_TASK_QUEST_IDS.slice(5);
    if (campaignLevel !== 1) return [];
    return SANDBOX_COVE_EMBARK_QUEST_IDS;
  }
  if (deck === "warrens") {
    if (!contentPacks?.includes("warrens")) return [];
    if (campaignLevel === 1) return formalWarrensLevelOneQuestIds(warrensLevelOneQuests);
    if (campaignLevel === 2) return formalWarrensLevelTwoQuestIds(warrensLevelTwoQuests);
    return formalWarrensLevelThreeQuestIds(warrensLevelThreeQuests);
  }
  if (!contentPacks?.includes("weald")) return [];
  if (campaignLevel === 2 && higherQuests === "tasks-v1")
    return [
      "quest:weald:p006",
      "quest:weald:p007",
      "quest:weald:p008",
      "quest:weald:p009",
      "quest:weald:p010",
    ];
  if (campaignLevel === 3 && higherQuests === "tasks-v1")
    return [
      "quest:weald:p011",
      "quest:weald:p012",
      "quest:weald:p013",
      "quest:weald:p014",
      "quest:weald:p015",
    ];
  if (campaignLevel === 3 && higherQuests) return ["quest:weald:p015"];
  if (campaignLevel !== 1) return [];
  return SANDBOX_WEALD_EMBARK_QUEST_IDS;
}

/** 单地点剩余普通任务（不含当前进行中任务与弃置）。 */
export function remainingQuestIdsForLocationDeck(
  deck: HamletLocationQuestDeck,
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  currentQuestId: string,
  discarded: readonly string[],
  higherQuests?: true | "tasks-v1",
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
  warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion,
): readonly BasicQuestId[] {
  return questIdsForLocationDeck(
    deck,
    campaignLevel,
    contentPacks,
    higherQuests,
    warrensLevelOneQuests,
    warrensLevelTwoQuests,
    warrensLevelThreeQuests,
  ).filter((id) => id !== currentQuestId && !discarded.includes(id));
}

export type HamletQuestDrawModePlan = {
  readonly optionId: HamletQuestDrawOptionId;
  readonly label: string;
};

/** 合法抽法：单堆≥2 可抽 2；两堆各≥1 可各抽 1（已选扩展地点包且 I 级才有扩展堆）。 */
export function legalHamletQuestDrawModes(
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  currentQuestId: string,
  discarded: readonly string[],
  higherQuests?: true | "tasks-v1",
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
  warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion,
): readonly HamletQuestDrawModePlan[] {
  if (!hamletExpansionLocationDrawEnabled(contentPacks, warrensLevelOneQuests)) return [];
  const remainingByDeck = Object.fromEntries(
    HAMLET_LOCATION_QUEST_DECKS.map((deck) => [
      deck,
      remainingQuestIdsForLocationDeck(
        deck,
        campaignLevel,
        contentPacks,
        currentQuestId,
        discarded,
        higherQuests,
        warrensLevelOneQuests,
        warrensLevelTwoQuests,
        warrensLevelThreeQuests,
      ),
    ]),
  ) as Partial<Record<HamletLocationQuestDeck, readonly BasicQuestId[]>>;
  const modes: HamletQuestDrawModePlan[] = [];
  for (const spec of DECK_TWO_OPTIONS) {
    const ids = remainingByDeck[spec.deck] ?? [];
    if (ids.length >= 2) modes.push({ optionId: spec.optionId, label: spec.label });
  }
  for (const spec of DECK_SPLIT_OPTIONS) {
    const aIds = remainingByDeck[spec.a] ?? [];
    const bIds = remainingByDeck[spec.b] ?? [];
    if (aIds.length >= 1 && bIds.length >= 1)
      modes.push({ optionId: spec.optionId, label: spec.label });
  }
  return modes;
}

/** 未选地点扩展包或沿用混合内容包过滤时的单池剩余（与改前一致，不按地点分堆）。 */
export function remainingQuestIdsSinglePool(
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  currentQuestId: string,
  discarded: readonly string[],
): readonly BasicQuestId[] {
  const levelPool =
    contentPacks !== undefined
      ? questsForContentPacks(campaignLevel, contentPacks)
      : questsForCampaignLevel(campaignLevel);
  return levelPool
    .map((q) => q.id)
    .filter((id) => id !== currentQuestId && !discarded.includes(id));
}

export function remainingWealdQuestIdsForCampaignDiscard(
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  discarded: readonly string[],
): readonly BasicQuestId[] {
  return questIdsForLocationDeck("weald", campaignLevel, contentPacks).filter(
    (id) => !discarded.includes(id),
  );
}

export function remainingCoveQuestIdsForCampaignDiscard(
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  discarded: readonly string[],
): readonly BasicQuestId[] {
  return questIdsForLocationDeck("cove", campaignLevel, contentPacks).filter(
    (id) => !discarded.includes(id),
  );
}

export function shuffleIds(ids: readonly string[], seed: number, cursor: number) {
  const rng = createRng(seed),
    deck = [...ids];
  for (let i = 0; i < cursor; i++) rng.next();
  let nextCursor = cursor;
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    nextCursor++;
  }
  return { deck, cursor: nextCursor };
}

function deckShortLabel(deck: HamletLocationQuestDeck): string {
  if (deck === "ruins") return "遗迹";
  if (deck === "weald") return "Weald";
  return deck === "cove" ? "Cove" : "Warrens";
}

export function executeHamletQuestDrawMode(
  mode: HamletQuestDrawOptionId,
  seed: number,
  cursor: number,
  campaignLevel: CampaignLevel,
  contentPacks: readonly ContentPackId[] | undefined,
  currentQuestId: string,
  discarded: readonly string[],
  higherQuests?: true | "tasks-v1",
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
  warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion,
):
  | { readonly offers: readonly BasicQuestId[]; readonly cursor: number }
  | { readonly reason: string } {
  const remainingByDeck = Object.fromEntries(
    HAMLET_LOCATION_QUEST_DECKS.map((deck) => [
      deck,
      [
        ...remainingQuestIdsForLocationDeck(
          deck,
          campaignLevel,
          contentPacks,
          currentQuestId,
          discarded,
          higherQuests,
          warrensLevelOneQuests,
          warrensLevelTwoQuests,
          warrensLevelThreeQuests,
        ),
      ],
    ]),
  ) as Record<HamletLocationQuestDeck, BasicQuestId[]>;

  for (const spec of DECK_TWO_OPTIONS) {
    if (mode !== spec.optionId) continue;
    const ids = remainingByDeck[spec.deck];
    if (ids.length < 2)
      return {
        reason: `${deckShortLabel(spec.deck)} 任务堆剩余不足 2 张，无法按所选抽法抽牌`,
      };
    const drawn = shuffleIds(ids, seed, cursor);
    return { offers: drawn.deck.slice(0, 2) as BasicQuestId[], cursor: drawn.cursor };
  }

  for (const spec of DECK_SPLIT_OPTIONS) {
    if (mode !== spec.optionId) continue;
    const aIds = remainingByDeck[spec.a];
    const bIds = remainingByDeck[spec.b];
    if (aIds.length < 1 || bIds.length < 1)
      return {
        reason: `${deckShortLabel(spec.a)} 与 ${deckShortLabel(spec.b)} 任务堆须各至少有 1 张，无法各抽 1`,
      };
    const aDrawn = shuffleIds(aIds, seed, cursor);
    const bDrawn = shuffleIds(bIds, seed, aDrawn.cursor);
    return {
      offers: [aDrawn.deck[0]!, bDrawn.deck[0]!] as BasicQuestId[],
      cursor: bDrawn.cursor,
    };
  }
  return { reason: "任务抽法无效" };
}
