import { UNSETTLING_DARKNESS } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import { WEALD_HIGHER_BOSS_ENTRIES } from "../../weald/bosses/higher-boss-entries";
import { skillBelongsToFormalHero } from "../core/formal-roster-catalog";
import {
  asQuestMapPairingQuest,
  basicQuests,
} from "../../../../data/src/shared/quests/basic-quests";
import {
  embarkQuestMapCandidates,
  pickEmbarkQuestMapLayout,
} from "../../../../data/src/shared/quests/quest-map-pairing";
import { sandboxExpeditionEmbarkBlockReason } from "../../../../data/src/shared/quests/quest-map-pairing";
import {
  executeHamletQuestDrawMode,
  shuffleIds,
  HAMLET_LOCATION_QUEST_DECKS,
  hamletExpansionLocationDrawEnabled,
  legalHamletQuestDrawModes,
  remainingQuestIdsForLocationDeck,
  remainingQuestIdsSinglePool,
  questIdsForLocationDeck,
  type HamletQuestDrawOptionId,
} from "./hamlet-location-quest-draw";
import type { BasicQuestId } from "../../../../data/src/shared/quests/basic-quests";
import {
  roomDistributionEmbarkBlockReason,
  roomDistributionSchema,
} from "../../../../data/src/shared/quests/dungeon-layout";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import type { DungeonState } from "../dungeon/dungeon";
import { createLootState } from "../trinkets/loot";
import { createRng } from "../core/rng";
import { buildingLevelsProblem } from "./hamlet-buildings";
import { conditionPoolProblem } from "../core/conditions";
import { trinketPoolProblem, trinketDeck, setTrinketDeck } from "../trinkets/trinket-acquisition";
import { assignCoveTaintedTrinketsOnEmbark } from "../../cove/quests/p015-tainted-trinkets";
import { heroSkillSlotCount } from "../../core/heroes/hero-loadout";
import { readCampaignLevel } from "./hamlet-campaign";
import { scoutAheadPlanProblem } from "./hamlet-scout-ahead";
import { expandRoomDistributionForEmbark } from "../core/room-distribution-expand";
import { roomCardsForQuest } from "../dungeon/dungeon-objective";
import {
  FACE_EMBARK_LAYOUT_PLACED,
  resolveFaceTheThreatEmbarkForChoose,
  resolveFaceTheThreatOfferAtNextQuest,
} from "../../core/bosses/face-the-threat-embark-runtime";
import { FACE_THE_THREAT_QUEST_ID, isFaceTheThreatQuestId } from "../../core/bosses/quest-bridge";
import { darkestActEntryPending } from "../../core/quests/darkest-entry";
import { isDarkestQuest, setupDarkestDungeon } from "../../core/quests/darkest-setup";

import { placeFaceTheThreatRooms } from "../../core/bosses/edge-room-placement";
import { nextExpeditionLocationDecks } from "./hamlet-location-embark";
import { coveBossExpeditionRegion } from "../../cove/quests/campaign-expedition";
import { warrensBossExpeditionRegion } from "../../warrens/quests/campaign-expedition";

type Hero = DungeonState["heroes"][number];

function presentHamletNextQuestOffer(
  state: GameState,
  d: NonNullable<GameState["dungeon"]>,
  campaignLevel: ReturnType<typeof readCampaignLevel>,
  offers: readonly BasicQuestId[],
  cursor: number,
): ApplyResult {
  const pending = {
    id: `hamlet-next-quest:${d.decision}`,
    actorId: "party",
    prompt:
      offers.length === 1
        ? `仅剩一张已接通${["", "I", "II", "III"][campaignLevel]}级任务：确认出征`
        : "选择下一任务：抽到的两张中保留一张，另一张永久移出",
    options: offers.map((id) => {
      const quest = basicQuests.find((q) => q.id === id)!;
      return { id, label: quest.name };
    }),
  };
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor,
        pending,
        decision: d.decision + 1,
        nextQuestOffers: offers,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `下一任务候选项：${offers
          .map((id) => basicQuests.find((q) => q.id === id)!.name)
          .join(" / ")}`,
      },
    ],
    pendingChoice: pending,
  };
}

function shuffleKinds(
  kinds: readonly DungeonState["rooms"][number]["kind"][],
  seed: number,
  cursor: number,
) {
  const rng = createRng(seed),
    tokens = [...kinds];
  for (let i = 0; i < cursor; i++) rng.next();
  let nextCursor = cursor;
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j]!, tokens[i]!];
    nextCursor++;
  }
  return { tokens, cursor: nextCursor };
}

/** 出征时把原装备换成临时卡，计划保留供任务结束归还。 */
export function applyTemporarySkillUpgrades(
  heroes: readonly Hero[],
  catalog: NonNullable<DungeonState["battleCatalog"]>,
): { readonly heroes: readonly Hero[] } | { readonly reason: string } {
  const next: Hero[] = [];
  for (const hero of heroes) {
    const plans = hero.nextQuestSkillUpgrades;
    if (plans === undefined) {
      next.push(hero);
      continue;
    }
    if (
      !Array.isArray(plans) ||
      plans.some((u) => !u) ||
      new Set(plans.map((u) => u.originalSkillId)).size !== plans.length ||
      !Array.isArray(hero.skillIds) ||
      new Set(hero.skillIds).size !== hero.skillIds.length
    )
      return { reason: "铁匠临时技能计划无效，未出征" };
    let skillIds = [...hero.skillIds];
    for (const plan of plans) {
      const original = catalog.skills.find((s) => s.id === plan.originalSkillId);
      const temporary = catalog.skills.find((s) => s.id === plan.temporarySkillId);
      const stat = catalog.heroStats.find((s) => s.id === hero.heroStatId);
      if (
        !skillIds.includes(plan.originalSkillId) ||
        !original?.name ||
        !temporary ||
        temporary.verification.unverified ||
        temporary.name !== original.name ||
        !skillBelongsToFormalHero(stat?.name ?? "", temporary) ||
        !skillBelongsToFormalHero(stat?.name ?? "", original) ||
        ![2, 3].includes(temporary.level) ||
        temporary.level < original.level
      )
        return { reason: "临时技能卡缺失、未核实或与原卡不匹配，未出征" };
      skillIds = skillIds.map((id) => (id === plan.originalSkillId ? plan.temporarySkillId : id));
    }
    next.push({
      ...hero,
      skillIds,
      ...(hero.combat ? { combat: { ...hero.combat, skillIds } } : {}),
    });
  }
  return { heroes: next };
}

/** 任务结束归还当前计划中的原卡（可能已是Guild永久卡），并清除计划与未掷奖励骰字段。 */
export function restoreTemporarySkillUpgrades(heroes: readonly Hero[]): readonly Hero[] {
  return heroes.map((hero) => {
    const { nextQuestSkillUpgrades: plans, nextQuestProvisionDice: _dice, ...base } = hero;
    void _dice;
    let skillIds = hero.skillIds ? [...hero.skillIds] : hero.skillIds;
    if (plans?.length && skillIds) {
      for (const plan of plans) {
        if (skillIds.includes(plan.temporarySkillId))
          skillIds = skillIds.map((id) =>
            id === plan.temporarySkillId ? plan.originalSkillId : id,
          );
      }
    }
    return {
      ...base,
      ...(skillIds ? { skillIds } : {}),
      ...(hero.combat && skillIds ? { combat: { ...hero.combat, skillIds } } : {}),
    };
  });
}

export function washNomadDisplay(
  pool: NonNullable<DungeonState["trinkets"]>,
  seed: number,
  cursor: number,
) {
  if (pool.display === undefined) return { pool, cursor };
  let next = pool;
  for (const level of [pool.level, ...(pool.inactive ?? []).map((p) => p.level)]) {
    const display = pool.display.filter((id) =>
      pool.cards.some((c) => c.id === id && c.level === level),
    );
    // 保持旧I级已买空陈列的洗牌序列；非当前级无陈列不消费RNG。
    if (!display.length && (level !== pool.level || pool.level !== 1)) continue;
    const shuffled = shuffleIds([...trinketDeck(next, level)!.deck, ...display], seed, cursor);
    next = setTrinketDeck(next, level, shuffled.deck);
    cursor = shuffled.cursor;
  }
  const { display: _display, ...rest } = next;
  void _display;
  return {
    pool: { ...rest, incoming: null },
    cursor,
  };
}

function embarkProblem(state: GameState, allowPending: boolean): string | null {
  const d = state.dungeon,
    h = d?.hamlet;
  if (h?.finalPreparation) return "最后村庄准备后应进入最终战，不能重新抽普通任务；最终战尚未接线";
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    !d.questSummary?.awarded ||
    h?.phase !== "preparationComplete" ||
    h.active ||
    (!allowPending && d.pending) ||
    !d.battleCatalog ||
    !d.conditions ||
    !d.trinkets ||
    !d.roomCards ||
    !d.monsterPool ||
    !d.curio ||
    !d.explorationSetup ||
    d.heroes.length !== 4 ||
    d.heroes.some((hero) => {
      const level = hero.level;
      const stat = d.battleCatalog!.heroStats.find((s) => s.id === hero.heroStatId);
      return (
        hero.dead ||
        !hero.attributesVerified ||
        !hero.heroStatId ||
        ![1, 2, 3].includes(level!) ||
        !stat?.attributesVerified ||
        stat.level !== level ||
        (hero.heroLevel !== undefined && hero.heroLevel !== level) ||
        hero.life !== stat.life ||
        !Number.isSafeInteger(hero.stress) ||
        hero.stress < 0 ||
        hero.stress > 9 ||
        !Array.isArray(hero.skillIds) ||
        hero.skillIds.length !== heroSkillSlotCount(level!)
      );
    }) ||
    ["aggressive", "defensive", "ranged", "support"].some(
      (stance) => d.heroes.filter((hero) => hero.stance === stance).length !== 1,
    ) ||
    !Number.isSafeInteger(d.gold) ||
    d.gold < 0 ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0
  )
    return "须在村庄准备完成后、无待选且四名已核实英雄（I–III，技能槽=2+HL）齐全时出征下一任务";
  return (
    scoutAheadPlanProblem(d.nextQuestRoomReveals) ??
    buildingLevelsProblem(d) ??
    conditionPoolProblem(d.conditions, d.heroes) ??
    trinketPoolProblem(d.trinkets, d.heroes)
  );
}

/** §4.1：准备天数用尽后抽至多两张当前战役等级已接通任务；已进行/未选永久弃掉。 */
export function offerNextQuest(state: GameState): ApplyResult {
  const reason = embarkProblem(state, false);
  if (reason) return rejectBattleCommand(state, reason);
  const d = state.dungeon!;
  const campaignLevel = readCampaignLevel(d);
  const current = d.questSummary!.questId;
  const discarded = d.discardedQuests ?? [];
  const currentQuest = basicQuests.find((q) => q.id === current);
  if (
    !currentQuest ||
    !Array.isArray(discarded) ||
    discarded.some((id) => typeof id !== "string" || !id) ||
    new Set(discarded).size !== discarded.length ||
    // 同级内上一任务必须已记入弃置才算非法重复；跨级推进后旧任务本就在弃置中。
    (discarded.includes(current) && currentQuest.level === campaignLevel)
  )
    return rejectBattleCommand(state, "上一任务弃置记录无效，未抽下一任务");

  // §14.7.1 / §14.7.3：Act III Boss 后不再抽普通任务或 2 选 1，唯一入口是最暗地牢。
  if (darkestActEntryPending(d))
    return rejectBattleCommand(
      state,
      "第 4 幕只打一张最暗任务：Act III Boss 后的村庄阶段结束后用「进入最暗地牢」入口，不再抽普通任务",
    );

  const faceOffer = resolveFaceTheThreatOfferAtNextQuest(state);
  if (faceOffer.kind === "refused") return faceOffer.result;
  if (faceOffer.kind === "ok") {
    const faceQuest = basicQuests.find((q) => q.id === FACE_THE_THREAT_QUEST_ID)!;
    const offers = [FACE_THE_THREAT_QUEST_ID] as const;
    const pending = {
      id: `hamlet-next-quest:${d.decision}`,
      actorId: "party",
      prompt: "当前幕普通任务已完成：出征 Face the Threat!（不抽任务卡）",
      options: [{ id: FACE_THE_THREAT_QUEST_ID, label: faceQuest.name }],
    };
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          pending,
          decision: d.decision + 1,
          nextQuestOffers: offers,
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `下一任务候选项：${faceQuest.name}（Face the Threat；不消耗 RNG 洗牌）`,
        },
      ],
      pendingChoice: pending,
    };
  }

  if (hamletExpansionLocationDrawEnabled(d.contentPacks, d.warrensLevelOneQuests)) {
    const allRemaining = HAMLET_LOCATION_QUEST_DECKS.flatMap((deck) =>
      remainingQuestIdsForLocationDeck(
        deck,
        campaignLevel,
        d.contentPacks,
        current,
        discarded,
        d.wealdHigherQuestOffers,
        d.warrensLevelOneQuests,
        d.warrensLevelTwoQuests,
        d.warrensLevelThreeQuests,
      ),
    );
    if (!allRemaining.length)
      return rejectBattleCommand(
        state,
        `已无剩余已接通${["", "I", "II", "III"][campaignLevel]}级任务可出征`,
      );
    if (allRemaining.length === 1)
      return presentHamletNextQuestOffer(state, d, campaignLevel, [allRemaining[0]!], d.cursor);
    const modes = legalHamletQuestDrawModes(
      campaignLevel,
      d.contentPacks,
      current,
      discarded,
      d.wealdHigherQuestOffers,
      d.warrensLevelOneQuests,
      d.warrensLevelTwoQuests,
      d.warrensLevelThreeQuests,
    );
    if (!modes.length)
      return rejectBattleCommand(
        state,
        `已无剩余已接通${["", "I", "II", "III"][campaignLevel]}级任务可出征`,
      );
    if (modes.length === 1) {
      const drawn = executeHamletQuestDrawMode(
        modes[0]!.optionId,
        state.seed,
        d.cursor,
        campaignLevel,
        d.contentPacks,
        current,
        discarded,
        d.wealdHigherQuestOffers,
        d.warrensLevelOneQuests,
        d.warrensLevelTwoQuests,
        d.warrensLevelThreeQuests,
      );
      if ("reason" in drawn) return rejectBattleCommand(state, drawn.reason);
      return presentHamletNextQuestOffer(state, d, campaignLevel, drawn.offers, drawn.cursor);
    }
    const pending = {
      id: `hamlet-quest-draw:${d.decision}`,
      actorId: "party",
      prompt: "选择任务抽法：从已选地点的任务堆抽取候选（地点扩展规则书；各地点堆互不混洗）",
      options: modes.map((m) => ({ id: m.optionId, label: m.label })),
    };
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          pending,
          decision: d.decision + 1,
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `待选任务抽法：${modes.map((m) => m.label).join(" / ")}（未消耗 RNG）`,
        },
      ],
      pendingChoice: pending,
    };
  }

  const remaining = remainingQuestIdsSinglePool(campaignLevel, d.contentPacks, current, discarded);
  if (!remaining.length)
    return rejectBattleCommand(
      state,
      `已无剩余已接通${["", "I", "II", "III"][campaignLevel]}级任务可出征`,
    );
  const drawn = shuffleIds(remaining, state.seed, d.cursor);
  const offers = drawn.deck.slice(0, Math.min(2, remaining.length)) as BasicQuestId[];
  return presentHamletNextQuestOffer(state, d, campaignLevel, offers, drawn.cursor);
}

/** 扩展地点先选抽法，再洗牌进入 2 选 1。 */
export function chooseHamletQuestDrawMode(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const reason = embarkProblem(state, true);
  const d = state.dungeon!;
  const pending = d.pending;
  if (
    reason ||
    !hamletExpansionLocationDrawEnabled(d.contentPacks, d.warrensLevelOneQuests) ||
    !pending?.id.startsWith("hamlet-quest-draw:") ||
    pending.id !== choiceId ||
    !pending.options.some((o) => o.id === optionId)
  )
    return rejectBattleCommand(state, reason ?? "任务抽法选择无效或已过期");
  const campaignLevel = readCampaignLevel(d);
  const current = d.questSummary!.questId;
  const discarded = d.discardedQuests ?? [];
  const drawn = executeHamletQuestDrawMode(
    optionId as HamletQuestDrawOptionId,
    state.seed,
    d.cursor,
    campaignLevel,
    d.contentPacks,
    current,
    discarded,
    d.wealdHigherQuestOffers,
    d.warrensLevelOneQuests,
    d.warrensLevelTwoQuests,
    d.warrensLevelThreeQuests,
  );
  if ("reason" in drawn) return rejectBattleCommand(state, drawn.reason);
  const { pending: _pending, ...dungeonBase } = d;
  void _pending;
  return presentHamletNextQuestOffer(
    state,
    { ...dungeonBase, decision: d.decision } as typeof d,
    campaignLevel,
    drawn.offers,
    drawn.cursor,
  );
}

export function resolveReleaseTheHoundChoice(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  const p = d?.pending;
  const choice = d?.hamlet?.releaseTheHoundChoice;
  if (
    !d ||
    !p ||
    p.id !== choiceId ||
    !p.id.startsWith("hamlet-release-hound:") ||
    !choice ||
    !choice.layoutIds.includes(optionId)
  ) {
    return rejectBattleCommand(state, "Release the Hound 板块选择无效");
  }
  const { releaseTheHound: _rth, releaseTheHoundChoice: _rthChoice, ...hamletRest } = d.hamlet!;
  void _rth;
  void _rthChoice;
  const cleared: GameState = {
    ...state,
    dungeon: {
      ...d,
      pending: null,
      hamlet: hamletRest,
    },
  };
  return chooseNextQuestWithLayout(cleared, choice.questId, choice.bossEdgeRooms, optionId);
}

/** 选定任务后布置新地牢：保留战役资源，应用临时技能，游商陈列洗回，进入开局补给。 */
export function chooseNextQuest(
  state: GameState,
  choiceId: string,
  optionId: string,
  bossEdgeRooms = true,
): ApplyResult {
  const reason = embarkProblem(state, true),
    d = state.dungeon!,
    pending = d.pending;
  if (
    reason ||
    !pending?.id.startsWith("hamlet-next-quest:") ||
    pending.id !== choiceId ||
    !pending.options.some((o) => o.id === optionId) ||
    !d.nextQuestOffers ||
    d.nextQuestOffers.length < 1 ||
    d.nextQuestOffers.length > 2 ||
    new Set(d.nextQuestOffers).size !== d.nextQuestOffers.length ||
    !d.nextQuestOffers.includes(optionId as BasicQuestId)
  )
    return rejectBattleCommand(state, reason ?? "下一任务选择无效或已过期");
  return chooseNextQuestWithLayout(state, optionId, bossEdgeRooms);
}

function chooseNextQuestWithLayout(
  state: GameState,
  optionId: string,
  bossEdgeRooms: boolean,
  chosenLayoutId?: string,
): ApplyResult {
  const d = state.dungeon!;
  const quest = basicQuests.find((q) => q.id === optionId);
  const campaignLevel = readCampaignLevel(d);
  if (!quest) return rejectBattleCommand(state, "未知任务，未出征");
  const warrensQuestAllowed =
    quest.expeditionRegion === "warrens" &&
    questIdsForLocationDeck(
      "warrens",
      campaignLevel,
      d.contentPacks,
      undefined,
      d.warrensLevelOneQuests,
      d.warrensLevelTwoQuests,
      d.warrensLevelThreeQuests,
    ).includes(quest.id);
  if (quest.expeditionRegion === "warrens" && !warrensQuestAllowed)
    return rejectBattleCommand(state, "Warrens 任务未获当前战役的正式出征准入");
  const locationBlock = sandboxExpeditionEmbarkBlockReason(
    quest.expeditionRegion,
    quest.id,
    d.contentPacks,
    d.wealdHigherQuestOffers,
    d.mode,
  );
  if (locationBlock && !warrensQuestAllowed) return rejectBattleCommand(state, locationBlock);
  const faceEmbark = resolveFaceTheThreatEmbarkForChoose(state, optionId);
  if (faceEmbark.kind === "refused") return faceEmbark.result;
  if (!isFaceTheThreatQuestId(quest.id) && quest.level !== campaignLevel)
    return rejectBattleCommand(state, "任务等级与战役等级不符，未出征");
  if (d.trinkets!.level !== campaignLevel)
    return rejectBattleCommand(state, "地牢饰品等级须等于战役等级，未出征");
  const applied = applyTemporarySkillUpgrades(d.heroes, d.battleCatalog!);
  if ("reason" in applied) return rejectBattleCommand(state, applied.reason);
  const washed = washNomadDisplay(d.trinkets!, state.seed, d.cursor);
  if (trinketPoolProblem(washed.pool, applied.heroes))
    return rejectBattleCommand(state, trinketPoolProblem(washed.pool, applied.heroes)!);
  const candidates = embarkQuestMapCandidates(asQuestMapPairingQuest(quest));
  if (d.hamlet?.releaseTheHound && !chosenLayoutId && candidates.length >= 2) {
    const idx1 = Math.abs(state.seed + washed.cursor) % candidates.length;
    const idx2 =
      (idx1 + 1 + (Math.abs(state.seed + washed.cursor + 1) % (candidates.length - 1))) %
      candidates.length;
    const pickedLayouts = [candidates[idx1]!, candidates[idx2]!];
    const pending = {
      id: `hamlet-release-hound:${d.decision}`,
      prompt: `Release the Hound（${quest.name}）：从抽出的 2 张地牢板块中选择 1 张出征`,
      options: pickedLayouts.map((l) => ({
        id: l.id,
        label: `选择地牢板块 ${l.id}`,
      })),
    };
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          decision: d.decision + 1,
          pending,
          hamlet: {
            ...d.hamlet,
            releaseTheHoundChoice: {
              questId: optionId,
              layoutIds: pickedLayouts.map((l) => l.id),
              bossEdgeRooms,
            },
          },
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `Release the Hound：为 ${quest.name} 抽出 2 张地牢板块待选`,
        },
      ],
      pendingChoice: pending,
    };
  }
  const parsedLayout = chosenLayoutId
    ? candidates.find((c) => c.id === chosenLayoutId)!
    : pickEmbarkQuestMapLayout(asQuestMapPairingQuest(quest), state.seed, washed.cursor);
  const template = roomDistributionSchema.parse(quest.distribution);
  const expanded = expandRoomDistributionForEmbark(template, state.seed, washed.cursor);
  const distribution = expanded.distribution;
  const embarkBlock = roomDistributionEmbarkBlockReason(distribution);
  if (embarkBlock) return rejectBattleCommand(state, embarkBlock);
  const slots = parsedLayout.nodes.filter((n) => n.kind === "room");
  const kinds = distribution.counts.flatMap((c) => Array.from({ length: c.count }, () => c.kind));
  if (kinds.length !== slots.length || parsedLayout.unresolvedMarkers?.length)
    return rejectBattleCommand(state, "下一任务地图/代币不一致，未出征");
  let shuffled;
  try {
    shuffled =
      faceEmbark.kind === "ok" && bossEdgeRooms
        ? placeFaceTheThreatRooms(parsedLayout, kinds, state.seed, expanded.cursor)
        : shuffleKinds(kinds, state.seed, expanded.cursor);
  } catch (error) {
    return rejectBattleCommand(state, error instanceof Error ? error.message : "Boss 房间布置失败");
  }
  const priorDiscarded = d.discardedQuests ?? [];
  const newlyDiscarded = [
    d.questSummary!.questId,
    ...(d.nextQuestOffers ?? []).filter((id) => id !== optionId),
  ].filter((id) => !priorDiscarded.includes(id));
  const discardedQuests = [...priorDiscarded, ...newlyDiscarded];
  if (new Set(discardedQuests).size !== discardedQuests.length)
    return rejectBattleCommand(state, "任务弃置列表冲突，未出征");
  const { last: _last, ...curioBase } = d.curio!;
  void _last;
  let locationDecks;
  try {
    locationDecks = nextExpeditionLocationDecks(d, quest.id);
  } catch (error) {
    return rejectBattleCommand(state, error instanceof Error ? error.message : "地点来源无法重建");
  }
  const next = {
    ...(d.wealdHigherQuestOffers ? { wealdHigherQuestOffers: d.wealdHigherQuestOffers } : {}),
    ...(d.warrensLevelOneQuests ? { warrensLevelOneQuests: d.warrensLevelOneQuests } : {}),
    ...(d.warrensLevelTwoQuests ? { warrensLevelTwoQuests: d.warrensLevelTwoQuests } : {}),
    ...(d.warrensLevelThreeQuests ? { warrensLevelThreeQuests: d.warrensLevelThreeQuests } : {}),
    ...(d.warrensLevelOneBosses ? { warrensLevelOneBosses: true as const } : {}),
    ...(d.warrensVvulfI ? { warrensVvulfI: true as const } : {}),
    ...(d.warrensSwinePrinceII ? { warrensSwinePrinceII: true as const } : {}),
    ...(d.warrensSwinePrinceIII ? { warrensSwinePrinceIII: true as const } : {}),
    ...(d.warrensFleshII ? { warrensFleshII: true as const } : {}),
    ...(d.warrensFleshIII ? { warrensFleshIII: true as const } : {}),
    ...(d.warrensVvulfII ? { warrensVvulfII: true as const } : {}),
    ...(d.warrensVvulfIII ? { warrensVvulfIII: true as const } : {}),
    ...(quest.id === "quest:weald:p015" ? { whisperingWoodsQuest: true as const } : {}),
    layout: parsedLayout,
    ...(d.initialQuestDrawMode ? { initialQuestDrawMode: d.initialQuestDrawMode } : {}),
    ...(d.contentPacks ? { contentPacks: d.contentPacks } : {}),
    mode: d.mode,
    ...(d.stygianRoomRules ? { stygianRoomRules: d.stygianRoomRules } : {}),
    ...(d.warrensGameplayRules ? { warrensGameplayRules: d.warrensGameplayRules } : {}),
    ...(d.warrensStygianRoomRules ? { warrensStygianRoomRules: d.warrensStygianRoomRules } : {}),
    cursor: shuffled.cursor,
    position: "S" as const,
    heroes: applied.heroes,
    ...(d.stagecoachHeroes ? { stagecoachHeroes: d.stagecoachHeroes } : {}),
    resolveCards: d.resolveCards,
    resolveDecks: d.resolveDecks,
    gold: d.gold,
    // 保留村庄期间已抽取（如 Pilfer）的 claimed；无池或已放置则新建十枚。
    lootPool: (() => {
      const fresh = { ...createLootState(), gold: d.gold };
      const loot = d.lootPool;
      if (!loot || loot.placed.length) return fresh;
      const canonical = createLootState().available;
      const ids = [...loot.available.map((t) => t.id), ...loot.claimedIds];
      if (
        new Set(ids).size !== ids.length ||
        ids.length !== 10 ||
        ids.some((id) => !canonical.some((t) => t.id === id)) ||
        loot.available.some((t) => !canonical.some((e) => e.id === t.id && e.kind === t.kind))
      )
        return fresh;
      return { ...loot, gold: d.gold, placed: [] };
    })(),
    ...(quest.id === "quest:p019" &&
    d.bossLocationSources &&
    (["boss:weald:hag:1", "boss:weald:brigandPounder:1", "boss:weald:shrieker:1"].includes(
      d.activeBossThreatScriptId ?? "",
    ) ||
      (d.wealdHigherBosses &&
        WEALD_HIGHER_BOSS_ENTRIES.some((e) => e.scriptId === d.activeBossThreatScriptId)))
      ? { bossExpeditionRegion: "weald" as const }
      : {}),
    ...(coveBossExpeditionRegion(d, quest.id) ? { bossExpeditionRegion: "cove" as const } : {}),
    ...(warrensBossExpeditionRegion(d, quest.id)
      ? { bossExpeditionRegion: "warrens" as const }
      : {}),
    battleCatalog: locationDecks?.battleCatalog ?? d.battleCatalog!,
    conditions: d.conditions!,
    trinkets: washed.pool,
    // 本任务的旁置目标房不进洗牌堆；其余牌序沿用带回的牌堆。
    roomCards: locationDecks?.roomCards ?? roomCardsForQuest(d.roomCards!, quest.id),
    monsterPool: locationDecks?.monsterPool ?? {
      ...d.monsterPool!,
      active: null,
    },
    curio: locationDecks?.curio ?? { ...curioBase, active: null },
    ...(locationDecks && "setAsideRoomCardId" in locationDecks && locationDecks.setAsideRoomCardId
      ? { setAsideRoomCardId: locationDecks.setAsideRoomCardId }
      : {}),
    ...(quest.id === "quest:weald:p002"
      ? { questExceptionCroneKills: 0, questExceptionComponentAvailable: true }
      : {}),
    ...(quest.id === "quest:weald:p003" ? { disinfectionOakCount: 0 } : {}),
    rooms: slots.map((n, i) => ({
      id: n.id,
      kind: shuffled.tokens[i]!,
      revealed: false,
    })),
    scoutBonus: false,
    phase: "awaitingProvisions" as const,
    pending: null,
    decision: d.decision + 1,
    exploration: null,
    visited: ["S"],
    campaignLevel,
    // 换任务保留实际威胁与已击败身份，不能只留下出征计划。
    ...(d.activeBossThreatScriptId ? { activeBossThreatScriptId: d.activeBossThreatScriptId } : {}),
    ...(d.imminentThreatDescriptionCardId
      ? { imminentThreatDescriptionCardId: d.imminentThreatDescriptionCardId }
      : {}),
    ...(d.unregisteredImminentThreatHold
      ? { unregisteredImminentThreatHold: d.unregisteredImminentThreatHold }
      : {}),
    ...(d.bossLocationSources ? { bossLocationSources: true as const } : {}),
    ...(d.wealdHigherBosses ? { wealdHigherBosses: true as const } : {}),
    ...(d.coveHigherBosses ? { coveHigherBosses: true as const } : {}),
    ...(d.shriekerProvisionSkipRolls ? { shriekerProvisionSkipRolls: true as const } : {}),
    ...(d.pounderDungeonThreats ? { pounderDungeonThreats: true as const } : {}),
    ...(d.pounderHamletThreats ? { pounderHamletThreats: true as const } : {}),
    ...(d.shriekerBossBattles ? { shriekerBossBattles: true as const } : {}),
    ...(d.pounderBossBattles ? { pounderBossBattles: true as const } : {}),
    ...(d.completedRegularQuests ? { completedRegularQuests: d.completedRegularQuests } : {}),
    ...(d.locationBossThreats ? { locationBossThreats: true as const } : {}),
    ...(d.defeatedWealdBossIdentities
      ? { defeatedWealdBossIdentities: d.defeatedWealdBossIdentities }
      : {}),
    ...(d.defeatedCoveBossIdentities
      ? { defeatedCoveBossIdentities: d.defeatedCoveBossIdentities }
      : {}),
    ...(d.defeatedWarrensBossIdentities
      ? { defeatedWarrensBossIdentities: d.defeatedWarrensBossIdentities }
      : {}),
    ...(d.defeatedRuinsBossIdentities
      ? { defeatedRuinsBossIdentities: d.defeatedRuinsBossIdentities }
      : {}),
    explorationSetup: {
      dungeonLevel: campaignLevel,
      light:
        d.nextQuestStartingLight === UNSETTLING_DARKNESS.startingLight
          ? UNSETTLING_DARKNESS.startingLight
          : 5,
      provisions: [],
    },
    rest: { questId: quest.id, used: false },
    questDistribution: {
      ...distribution,
      counts: distribution.counts.map((c) => ({ ...c })),
    }, // 已展开 counts，匹配 storedDistributionMatchesQuest
    ...(d.buildingLevels ? { buildingLevels: d.buildingLevels } : {}),
    ...(d.stagecoachXp !== undefined ? { stagecoachXp: d.stagecoachXp } : {}),
    ...(d.waitingHeroTokens !== undefined ? { waitingHeroTokens: d.waitingHeroTokens } : {}),
    ...(d.nextQuestProvisionFaceChoice ? { nextQuestProvisionFaceChoice: true as const } : {}),
    ...(quest.id === "quest:cove:p005" ? { covePurifyProvisionFlip: true as const } : {}),
    ...(quest.id === "quest:p011" ? { warmUpStartingProvisionTorchChoice: true as const } : {}),
    ...(d.nextQuestPartyProvisionDice !== undefined
      ? { nextQuestPartyProvisionDice: d.nextQuestPartyProvisionDice }
      : {}),
    ...(d.nextQuestLostShipment ? { nextQuestLostShipment: true as const } : {}),
    ...(d.nextQuestRoomReveals !== undefined
      ? { nextQuestRoomReveals: d.nextQuestRoomReveals }
      : {}),
    ...(d.deadHeroNames ? { deadHeroNames: d.deadHeroNames } : {}),
    ...(d.fallenHeroes ? { fallenHeroes: d.fallenHeroes } : {}),
    ...(d.deathChoiceCursor !== undefined ? { deathChoiceCursor: d.deathChoiceCursor } : {}),
    ...(d.replacementChoiceCursor !== undefined
      ? { replacementChoiceCursor: d.replacementChoiceCursor }
      : {}),
    discardedQuests,
    hamletMemory: {
      deck: [...d.hamlet!.deck],
      permanentlyRemoved: [...d.hamlet!.permanentlyRemoved],
    },
    ...(faceEmbark.kind === "ok"
      ? {
          faceTheThreatEmbarkPlan: bossEdgeRooms
            ? {
                ...faceEmbark.plan,
                roomPlacement: "edgeRooms" as const,
                layoutWiringHold: FACE_EMBARK_LAYOUT_PLACED,
              }
            : faceEmbark.plan,
        }
      : {}),
  } satisfies DungeonState;
  if (isDarkestQuest(quest.id)) {
    // 最暗任务换 16 房图、三 Boss 位、最暗怪物池与 III 级房间牌堆。
    let darkest: GameState;
    try {
      darkest = setupDarkestDungeon({ ...state, dungeon: next }, { startCursor: next.cursor });
    } catch (error) {
      return rejectBattleCommand(
        state,
        error instanceof Error ? error.message : "最暗地牢布置失败",
      );
    }
    return {
      state: darkest,
      events: [
        {
          type: "dungeonUpdated",
          message: `出征 ${quest.name}：最暗地牢布置完成（16 房间、3 Boss 位、最暗怪物池）；第 4 幕只此一张最暗任务`,
        },
      ],
    };
  }
  const lightNote =
    d.nextQuestStartingLight === UNSETTLING_DARKNESS.startingLight
      ? `；Unsettling Darkness起始光照${UNSETTLING_DARKNESS.startingLight}`
      : "";
  const merchantNote = d.nextQuestProvisionFaceChoice ? "；Traveling Merchants待改骰" : "";
  const warmUpNote =
    quest.id === "quest:p011" ? "；Warm Up the Halls待开局改Torch（QUEST p11）" : "";
  const faceNote =
    faceEmbark.kind === "ok"
      ? `；Face the Threat→${faceEmbark.plan.resolvedScriptId}（${faceEmbark.plan.combatEntry.combatMonsterCardId}；${bossEdgeRooms ? "边缘房代币已布置" : "等待布置边缘房代币"}）`
      : "";
  const dungeon =
    quest.id === "quest:cove:p015"
      ? assignCoveTaintedTrinketsOnEmbark(next, state.seed, next.cursor)
      : next;
  return {
    state: { ...state, dungeon },
    events: [
      {
        type: "dungeonUpdated",
        message: `出征 ${quest.name}：临时技能已装备，游商陈列已洗回，等待开局补给；未选/已完成任务永久弃置${lightNote}${merchantNote}${warmUpNote}${faceNote}`,
      },
    ],
  };
}
