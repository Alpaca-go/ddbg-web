import { isDeepHorrors } from "../../cove/quests/quest-xp";
import { withFanaticRules } from "../../core/bosses/fanatic/fanatic-rules-compat";
import { compareCodeUnits } from "../core/stable-json";
import { withReplayCardValidation } from "../core/card-validation";
import { restoreLegacyWealdTargets } from "../../weald/monsters/target-compat";
import { matchesWarrensCatalogCard } from "../../warrens/monsters/monster-sources";
import { hasApprovedHigherMonsterFields } from "../../../../data/src/core/monsters/verified-monster-entry";
import { withCoreMonsterHeaderRules } from "../../core/monsters/monster-header-compat";
import { migrateLegacyCardIds } from "./legacy-card-ids";
import { DARKEST_BOSS_CATALOG_CARD_IDS } from "../../core/bosses/darkest/darkest-boss-catalog";
import { RUINS_BOSS_CATALOG_CARD_IDS } from "../../core/bosses/ruins/ruins-combat-levels";
import darkestPool from "../../../../data/normalized/corebox/darkest_monster_pool.json";
import { upgradeFallenHeroSnapshot } from "../../core/heroes/fallen-heroes";
import {
  questSaveSchema,
  questSaveV1Schema,
  questSaveV2Schema,
  questStartSchema,
} from "../../../../data/src/shared/quest-save";
import type {
  QuestSave,
  QuestSaveV1,
  QuestSaveV2,
  QuestStart,
} from "../../../../data/src/shared/quest-save";
import { canonicalJson, digestRuleStateJson, ruleStateJson } from "./rule-state-projection";
import { isQuestProvisionId } from "./quest-provisions";
import { previousUnpayableObjective } from "../dungeon/dungeon-objective";
import { previousBreakThemDeployment, previousCarrionPool } from "../dungeon/dungeon-monsters";
import { createCoreDungeonQuest } from "../dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import { readCampaignLevel } from "../hamlet/campaign-level";
import { readRevealedInitiative } from "../dungeon/encounter";
import { followPartySeats, observeStatuses, type StatusOrigins } from "./status-origins";
import { applyCommand } from "../core/command";
import type { Command, GameEvent, GameState } from "../core/command";
import { normalizeContentPacks } from "../../../../data/src/shared/content-packs";
import { basicQuestEnabledForContentPacks } from "../../../../data/src/shared/quests/basic-quests";

/** 忽略JSON键顺序及不可序列化的undefined；保留数组/牌堆顺序。 */
function canonical(value: unknown): string {
  const sort = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object")
      return Object.fromEntries(
        Object.entries(v)
          .filter(([, field]) => field !== undefined)
          .sort(([a], [b]) => compareCodeUnits(a, b))
          .map(([key, field]) => [
            key,
            // 统一腐蚀译名；规则键、数值、数组顺序和其他字段不变。
            sort(
              key === "meaning_zh" && typeof field === "string"
                ? field.replaceAll("\u67af\u840e", "腐蚀")
                : field,
            ),
          ]),
      );
    return v;
  };
  return JSON.stringify(sort(value));
}

function canonicalReplay(game: GameState, legacySave: boolean): string {
  if (!legacySave || !game.trinketChoice?.legacyCardReview) return canonical(game);
  // 旧快照没有此标记，读档后保留它以续接已经打开的选择。
  const { legacyCardReview: _legacy, ...trinketChoice } = game.trinketChoice;
  void _legacy;
  return canonical({ ...game, trinketChoice });
}

/** v1 快照曾内嵌普通 Warrens 房的旧发布标记；其余字段仍与回放逐项比较。 */
function upgradeWarrensRoomMetadata(snapshot: unknown): unknown {
  if (!snapshot || typeof snapshot !== "object") return snapshot;
  const game = snapshot as GameState;
  const roomCards = game.dungeon?.roomCards;
  const cards = Array.isArray(roomCards?.cards)
    ? roomCards.cards.map((card: (typeof roomCards.cards)[number]) => {
        if (
          card?.location !== "warrens" ||
          (!/^room:warrens:0[1-9]$/.test(card.id) && !/^stygian_room:warrens:0[1-9]$/.test(card.id))
        )
          return card;
        if ("verifiedEffect" in card) {
          const { verifiedEffect, ...rest } = card as Record<string, unknown>;
          const effect = verifiedEffect as
            | { summary: string; runtimeReady: boolean; effectAreaBinding: string }
            | null
            | undefined;
          return {
            ...rest,
            reviewedEffect:
              effect?.runtimeReady === false && effect.effectAreaBinding === "partial"
                ? { ...effect, runtimeReady: true, effectAreaBinding: "confirmed" }
                : (effect ?? null),
          } as (typeof roomCards.cards)[number];
        }
        const effect = (card as Record<string, unknown>).reviewedEffect as
          { summary: string; runtimeReady: boolean; effectAreaBinding: string } | null | undefined;
        return effect?.runtimeReady === false && effect.effectAreaBinding === "partial"
          ? {
              ...card,
              reviewedEffect: { ...effect, runtimeReady: true, effectAreaBinding: "confirmed" },
            }
          : card;
      })
    : undefined;
  return {
    ...game,
    ...(cards && { dungeon: { ...game.dungeon, roomCards: { ...roomCards, cards } } }),
    ...(game.trinketChoice && {
      trinketChoice: {
        ...game.trinketChoice,
        original: upgradeWarrensRoomMetadata(game.trinketChoice.original),
      },
    }),
  };
}

export const QUEST_EVENT_LOG_LIMIT = 200;

/** 仅供本模块校验和历史输入回归重放。不得从这里直接恢复客户端状态。 */
export function replayQuestLog(...args: Parameters<typeof replayCommandsFromStart>) {
  return withReplayCardValidation(() => replayCommandsFromStart(...args));
}

/** 旧快照没有击杀字段。只剥离从完整战斗日志重算出的新增计数。 */
function withoutDeepHorrorsKills(game: GameState): GameState {
  if (game.dungeon?.coveUcaMajorKills === undefined) return game;
  const { coveUcaMajorKills, ...dungeon } = game.dungeon;
  void coveUcaMajorKills;
  return { ...game, dungeon };
}

/** 仅从已经公开的回合重建交接与状态来源，存档和摘要不记录这些展示信息。 */
export type CampaignJournal = {
  readonly seats?: readonly string[];
  readonly conditions?: StatusOrigins | undefined;
};

export function updateCampaignJournal(
  previous: CampaignJournal,
  before: GameState,
  after: GameState,
  command: Command,
  events: readonly GameEvent[],
  step: number,
): CampaignJournal {
  const party = after.dungeon?.heroes;
  if (!party || events.some((event) => event.type === "commandRefused")) return previous;
  let seats = previous.seats;
  const original = before.dungeon;
  if (original && original.heroes !== party) {
    const order = seats ?? original.heroes.map((hero) => hero.id);
    const next = followPartySeats(
      order,
      party,
      command.type === "joinPreparedReplacements" ? original.preparedReplacements : undefined,
    );
    if (next !== order || next.some((id, index) => id !== party[index]?.id)) seats = next;
  }
  const conditions = observeStatuses(previous.conditions, after, events, step);
  if (seats === previous.seats && conditions === previous.conditions) return previous;
  return { ...(seats && { seats }), conditions };
}

type ReplayProgress = (completed: number, total: number) => void;
type ReplayObserver = (index: number, command: Command, before: GameState) => void;

function replayCommandsFromStart(
  start: QuestStart,
  commands: readonly Command[],
  sources: CoreQuestSources,
  legacyFaceSetup = false,
  legacyFacePlan = false,
  legacyEntryPressure = false,
  observe?: ReplayObserver,
  progress?: ReplayProgress,
) {
  let game: GameState = createCoreDungeonQuest(
    start.seed,
    start.questId,
    start.mode,
    start.party,
    sources,
    start.bossEdgeRooms ?? false,
    start.stygianRoomRules ?? null,
    start.contentPacks,
    start.initialQuestDrawMode,
    start.whisperingWoodsQuest,
    start.wealdHigherQuestOffers,
    start.warrensLevelOneQuests,
    start.warrensStygianRoomRules,
    start.warrensGameplayRules,
  );
  if (!start.skillLightBeforeCrit) {
    const { skillLightBeforeCrit, ...legacy } = game;
    void skillLightBeforeCrit;
    game = legacy;
  }
  // 固定旧入口：p019曾错误沿用目录DL3，且未写战役等级；仅用于严格校验旧档。
  if (legacyFaceSetup && start.questId === "quest:p019" && game.dungeon?.explorationSetup) {
    const { campaignLevel: _level, ...d } = game.dungeon;
    void _level;
    game = {
      ...game,
      dungeon: { ...d, explorationSetup: { ...d.explorationSetup!, dungeonLevel: 3 } },
    };
  }
  const legacyWealdCount = start.legacyWealdTargetCommandCount;
  if (legacyWealdCount !== undefined) game = restoreLegacyWealdTargets(game);
  const coreHeaders = start.coreMonsterHeaderRules;
  const legacyHeaderCount = typeof coreHeaders === "object" ? coreHeaders.legacyCommandCount : null;
  if (legacyHeaderCount !== null) game = withCoreMonsterHeaderRules(game, true);
  const collectorPlacement = start.collectorPlacementRules;
  const legacyCollectorCount =
    typeof collectorPlacement === "object" ? collectorPlacement.legacyCommandCount : 0;
  const fanaticRules = start.fanaticRules;
  const legacyFanaticCount =
    typeof fanaticRules === "object" ? fanaticRules.legacyCommandCount : null;
  if (legacyFanaticCount !== null) game = withFanaticRules(game, true);
  const horrorRules = start.shufflingHorrorRules;
  const legacyHorrorCount = typeof horrorRules === "object" ? horrorRules.legacyCommandCount : 0;
  const midBossResolution = start.darkestMidBossResolution;
  const legacyMidBossCount =
    typeof midBossResolution === "object" ? midBossResolution.legacyCommandCount : 0;
  const ancestorReplication = start.ancestorReplicationRules;
  const legacyReplicationCount =
    typeof ancestorReplication === "object" ? ancestorReplication.legacyCommandCount : 0;
  const oldSummaries =
    typeof start.deepHorrorsRules === "object" ? start.deepHorrorsRules.legacyCommandCount : 0;
  if (oldSummaries > commands.length) throw new Error("旧 Deep Horrors 结算范围超出日志");
  let events: readonly GameEvent[] = [];
  let previousDisruptionDeck: readonly string[] | undefined;
  let beforeCarrion: GameState | undefined;
  let beforeArmy: GameState | undefined;
  let entryResolveTest = false;
  // 近期日志只从已接受的命令重建，不写入快照。events 仍表示末次操作。
  const eventLog: GameEvent[] = [];
  let journal: CampaignJournal = {};
  let revealedInitiative: ReturnType<typeof readRevealedInitiative> = [];
  progress?.(0, commands.length);
  for (const [index, command] of commands.entries()) {
    const beforeStep = game;
    observe?.(index, command, game);
    const oldPlan = game.dungeon?.faceTheThreatEmbarkPlan;
    const legacyWealdTargets = index < (legacyWealdCount ?? 0);
    const historicalCoreMonsterHeaders = index < (legacyHeaderCount ?? 0);
    // 旧日志中已生成的摘要和奖励不得追溯更改，尚未结算的远征保留回放所得的全部击杀。
    const oldSummary =
      index < oldSummaries &&
      command.type === "summarizeDungeonQuest" &&
      isDeepHorrors(game.dungeon?.questDistribution?.questId);
    const provisioning = game.dungeon?.phase === "awaitingProvisions";
    const oldEntry = legacyEntryPressure && provisioning;
    // 仅旧版战斗曾允许消耗任务药水。仍逐条执行窗口、英雄、效果与库存校验。
    const oldPotion =
      command.type === "useProvision" && game.battle && isQuestProvisionId(command.provisionId);
    const result = applyCommand(
      oldSummary
        ? { ...withoutDeepHorrorsKills(game), legacyDeepHorrorsSummary: true }
        : oldEntry
          ? { ...game, legacyEntryPressure: true }
          : oldPotion
            ? { ...game, legacyQuestPotionUse: true }
            : game,
      command,
      index < (start.legacyCardReviewCommandCount ?? 0),
      legacyWealdTargets,
      historicalCoreMonsterHeaders,
      index < legacyCollectorCount,
      index < (legacyFanaticCount ?? 0),
      index < legacyHorrorCount,
      index < legacyMidBossCount,
      index < legacyReplicationCount,
    );
    const refused = result.events.find((e) => e.type === "commandRefused");
    if (refused) throw new Error(`存档第${index + 1}条命令无法回放：${refused.message}`);
    if (
      command.type === "resolveChoice" &&
      command.optionId === "quest:p006" &&
      game.dungeon?.phase === "inHamlet" &&
      result.state.dungeon?.phase === "awaitingProvisions" &&
      result.state.dungeon.roomCards?.deck
    )
      previousDisruptionDeck = game.dungeon.roomCards?.deck ?? undefined;
    if (
      command.type === "prepareDungeonMonsters" &&
      game.dungeon?.questDistribution?.questId === "quest:warrens:p007"
    )
      beforeCarrion = game;
    if (
      command.type === "prepareDungeonMonsters" &&
      game.dungeon?.questDistribution?.questId === "quest:p009" &&
      result.state.dungeon?.monsterPool?.active?.monsters.length === 2 &&
      !game.dungeon.necromancerIIArmyUsed
    )
      beforeArmy = game;
    if (result.state.battle || !result.state.dungeon?.monsterPool?.active) {
      beforeCarrion = undefined;
      beforeArmy = undefined;
    }
    if (
      provisioning &&
      result.events.some((e) => e.type === "resolveTested" || e.type === "heartAttack")
    )
      entryResolveTest = true;
    game = result.state;
    if (oldPotion) {
      const { legacyQuestPotionUse: _oldPotion, ...current } = game;
      void _oldPotion;
      game = current;
    }
    if (oldEntry) {
      const { legacyEntryPressure: _oldEntry, ...current } = game;
      void _oldEntry;
      game = current;
    }
    if (oldSummary) {
      const { legacyDeepHorrorsSummary, ...current } = game;
      void legacyDeepHorrorsSummary;
      game = current;
    }
    if (legacyWealdTargets) game = restoreLegacyWealdTargets(game);
    if (historicalCoreMonsterHeaders) game = withCoreMonsterHeaderRules(game, true);
    if (legacyFacePlan && command.type === "establishImminentThreat" && oldPlan && game.dungeon)
      game = { ...game, dungeon: { ...game.dungeon, faceTheThreatEmbarkPlan: oldPlan } };
    events = result.events;
    journal = updateCampaignJournal(journal, beforeStep, game, command, events, index + 1);
    eventLog.push(...events);
    if (eventLog.length > QUEST_EVENT_LOG_LIMIT)
      eventLog.splice(0, eventLog.length - QUEST_EVENT_LOG_LIMIT);
    revealedInitiative = game.battle?.encounter
      ? readRevealedInitiative(revealedInitiative, events)
      : [];
    progress?.(index + 1, commands.length);
  }
  return {
    game,
    events,
    eventLog,
    revealedInitiative,
    journal,
    previousDisruptionDeck,
    beforeCarrion,
    beforeArmy,
    entryResolveTest,
  };
}

// 旧版连续出征 Disruption 时保留了回村洗好的九张牌，守卫战和回村都将被拒绝。
// 只用命令重放得到的原序验证旧快照。成功后仍返回按任务要求旁置两张牌的状态。
function legacyDisruptionProjection(game: GameState, deck: readonly string[] | undefined) {
  const d = game.dungeon;
  const rooms = d?.roomCards;
  if (
    d?.questDistribution?.questId !== "quest:p006" ||
    deck?.length !== 9 ||
    rooms?.deck?.length !== 7 ||
    rooms.active ||
    rooms.discard?.length
  )
    return;
  return { ...game, dungeon: { ...d, roomCards: { ...rooms, deck } } };
}
function replayCommands(commands: QuestSave["commands"]): Command[] {
  return commands.map((command): Command => {
    if (command.type === "playHeroSkill") {
      const {
        face,
        shuffleChoice,
        shufflePushDistance,
        trinketWindow,
        damageStoneWindow,
        ...base
      } = command;
      return {
        ...base,
        ...(damageStoneWindow === undefined ? {} : { damageStoneWindow }),
        ...(face === undefined ? {} : { face }),
        ...(trinketWindow === undefined ? {} : { trinketWindow }),
        ...(shuffleChoice === undefined ? {} : { shuffleChoice }),
        ...(shufflePushDistance === undefined ? {} : { shufflePushDistance }),
      };
    }
    if (command.type === "playHeroSkillTargets") {
      const { shuffleChoice, trinketWindow, damageStoneWindow, ...base } = command;
      return {
        ...base,
        ...(damageStoneWindow === undefined ? {} : { damageStoneWindow }),
        ...(shuffleChoice === undefined ? {} : { shuffleChoice }),
        ...(trinketWindow === undefined ? {} : { trinketWindow }),
      };
    }
    if (command.type === "startBattle") {
      return {
        type: "startBattle",
        ...(command.coveShanties ? { coveShanties: command.coveShanties } : {}),
        ...(command.shriekerProvisionSkipRolls
          ? { shriekerProvisionSkipRolls: true as const }
          : {}),
        ...(command.wealdUnprepared ? { wealdUnprepared: true as const } : {}),
        ...(command.wealdPrecious ? { wealdPrecious: true as const } : {}),
        ...(command.wealdAbyssalPuff ? { wealdAbyssalPuff: true as const } : {}),
        ...(command.wealdOurs ? { wealdOurs: true as const } : {}),
        ...(command.wealdClearingHeroes ? { wealdClearingHeroes: true as const } : {}),
        ...(command.wealdClearingMonsters ? { wealdClearingMonsters: true as const } : {}),
        ...(command.wealdWhisperingWoods ? { wealdWhisperingWoods: true as const } : {}),
        ...(command.allTrinkets ? { allTrinkets: true as const } : {}),
        ...(command.chainCrowding ? { chainCrowding: true as const } : {}),
        ...(command.inventoryOverflow ? { inventoryOverflow: true as const } : {}),
      };
    }
    if (command.type === "playMonsterSkill") {
      const { shuffleChoice, shuffleChoices, damageStoneWindow, toxicMushrooms, ...base } = command;
      return {
        ...base,
        ...(damageStoneWindow === undefined ? {} : { damageStoneWindow }),
        ...(shuffleChoice === undefined ? {} : { shuffleChoice }),
        ...(shuffleChoices === undefined ? {} : { shuffleChoices }),
        ...(toxicMushrooms === undefined ? {} : { toxicMushrooms }),
      };
    }
    return command;
  });
}
/** 早期网页 v1 目录统一省略高等级战斗卡页码。仅投影可信回放，不补写输入快照。 */
function withoutWebMonsterPages(game: GameState) {
  const catalog = game.dungeon?.battleCatalog;
  if (!catalog) return game;
  const approved = new Set(
    catalog.monsters.filter(hasApprovedHigherMonsterFields).map((c) => c.id),
  );
  const omitPages = <T extends { readonly id: string }>(card: T) =>
    approved.has(card.id) ? { ...card, pages: undefined } : card;
  return {
    ...game,
    dungeon: {
      ...game.dungeon,
      battleCatalog: { ...catalog, monsters: catalog.monsters.map(omitPages) },
    },
    ...(game.battle?.monsters
      ? { battle: { ...game.battle, monsters: game.battle.monsters.map(omitPages) } }
      : {}),
  };
}

function onlyAddedApprovedMonsterCards(old: GameState, restored: GameState): boolean {
  const before = old.battle?.monsters,
    after = restored.battle?.monsters;
  return (
    !!before &&
    !!after &&
    after.length >= before.length &&
    new Set(after.map((c) => c.id)).size === after.length &&
    canonical(after.filter((c) => before.some((old) => old.id === c.id))) === canonical(before) &&
    after
      .filter((c) => !before.some((old) => old.id === c.id))
      .every(
        (c) =>
          RUINS_BOSS_CATALOG_CARD_IDS.has(c.id) ||
          DARKEST_BOSS_CATALOG_CARD_IDS.has(c.id) ||
          darkestPool.cards.some((entry) => entry.combatCardId === c.id) ||
          (restored.dungeon?.battleCatalog?.monsters.some(
            (card) => card.id === c.id && card.level === 3 && hasApprovedHigherMonsterFields(card),
          ) &&
            restored.dungeon.monsterPool?.cards.some((entry) => entry.combatCardId === c.id)) ||
          matchesWarrensCatalogCard(c),
      )
  );
}

function validateSaveMetadataRanges(save: Pick<QuestSave, "rulesVersion" | "start" | "commands">) {
  if ((save.start.legacyCardReviewCommandCount ?? 0) > save.commands.length)
    throw new Error("旧卡牌口径的命令范围超出日志，未保存");
  const coreHeaders = save.start.coreMonsterHeaderRules;
  if (typeof coreHeaders === "object" && coreHeaders.legacyCommandCount > save.commands.length)
    throw new Error("旧怪物属性口径的命令范围超出日志，未保存");
  const collectorPlacement = save.start.collectorPlacementRules;
  if (
    typeof collectorPlacement === "object" &&
    collectorPlacement.legacyCommandCount > save.commands.length
  )
    throw new Error("旧 Collect All 口径的命令范围超出日志");
  const fanaticRules = save.start.fanaticRules;
  if (typeof fanaticRules === "object" && fanaticRules.legacyCommandCount > save.commands.length)
    throw new Error("旧 Fanatic 口径的命令范围超出日志");
  const shufflingHorrorRules = save.start.shufflingHorrorRules;
  const midBossResolution = save.start.darkestMidBossResolution;
  const ancestorReplication = save.start.ancestorReplicationRules;
  if (
    typeof ancestorReplication === "object" &&
    ancestorReplication.legacyCommandCount > save.commands.length
  )
    throw new Error("旧 Ancestor 复制术命令范围超出日志");
  if (
    typeof midBossResolution === "object" &&
    midBossResolution.legacyCommandCount > save.commands.length
  )
    throw new Error("旧最暗中途 Boss 结算的命令范围超出日志");
  if (
    typeof shufflingHorrorRules === "object" &&
    shufflingHorrorRules.legacyCommandCount > save.commands.length
  )
    throw new Error("旧 Shuffling Horror 口径的命令范围超出日志");
  const legacyWealdCount = save.start.legacyWealdTargetCommandCount;
  if (legacyWealdCount !== undefined && legacyWealdCount > save.commands.length)
    throw new Error("旧 Weald 目标数口径的命令范围与日志不一致，未保存");
}

function buildSaveHeader(start: QuestStart, game: GameState) {
  if (!basicQuestEnabledForContentPacks(start.questId, start.contentPacks))
    throw new Error("存档任务与开局内容包不一致，未保存");
  if (
    start.contentPacks &&
    canonical(normalizeContentPacks(start.contentPacks)) !== canonical(game.dungeon?.contentPacks)
  )
    throw new Error("开局内容包与当前战役不一致，未保存");
  const stygianRoomRules = start.stygianRoomRules ?? game.dungeon?.stygianRoomRules;
  return {
    format: "ddbg-core-quest" as const,
    rulesVersion: "core-quest-v1" as const,
    campaignLevel: readCampaignLevel(game.dungeon ?? {}),
    start: questStartSchema.parse({
      ...start,
      coreMonsterHeaderRules: start.coreMonsterHeaderRules ?? "printed-v1",
      collectorPlacementRules: start.collectorPlacementRules ?? "nearest-area",
      fanaticRules: start.fanaticRules ?? "printed-immunity-and-speed",
      shufflingHorrorRules: start.shufflingHorrorRules ?? "printed-attacks",
      darkestMidBossResolution: start.darkestMidBossResolution ?? "summon-placement-and-cleanup",
      ancestorReplicationRules: start.ancestorReplicationRules ?? "printed-attacks",
      ...(game.dungeon?.contentPacks?.includes("cove")
        ? { deepHorrorsRules: start.deepHorrorsRules ?? "all-kills" }
        : {}),
      ...(game.dungeon?.initialQuestDrawMode
        ? { initialQuestDrawMode: game.dungeon.initialQuestDrawMode }
        : {}),
      ...(game.dungeon?.contentPacks ? { contentPacks: game.dungeon.contentPacks } : {}),
      ...(game.dungeon?.warrensLevelOneQuests
        ? { warrensLevelOneQuests: game.dungeon.warrensLevelOneQuests }
        : {}),
      ...(stygianRoomRules ? { stygianRoomRules } : {}),
      ...(game.dungeon?.warrensGameplayRules
        ? { warrensGameplayRules: game.dungeon.warrensGameplayRules }
        : {}),
      ...(game.dungeon?.warrensStygianRoomRules
        ? { warrensStygianRoomRules: game.dungeon.warrensStygianRoomRules }
        : {}),
      ...(game.skillLightBeforeCrit ? { skillLightBeforeCrit: true } : {}),
    }),
  };
}

/** 大纲§3.3 / Phase4：v1 完整快照存档（兼容既有测试与工具）；纯函数，不依赖浏览器存储。 */
export function createQuestSave(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
  sources: CoreQuestSources,
): QuestSaveV1 {
  const header = buildSaveHeader(start, game);
  const save = questSaveV1Schema.parse({
    ...header,
    version: 1,
    commands,
    snapshot: JSON.parse(JSON.stringify(game)),
  });
  validateSaveMetadataRanges(save);
  const restored = replayQuestLog(save.start, replayCommands(save.commands), sources);
  if (save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {}))
    throw new Error("战役等级与任务入口及命令日志不一致，未保存");
  if (canonical(restored.game) !== canonical(save.snapshot))
    throw new Error("当前状态与任务入口及命令日志不一致，未保存");
  return save;
}

/** 将当前页面的只读状态投影为可传输的校验输入，无需跨线程复制整个卡牌库。 */
export function prepareCompactQuestSave(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
) {
  return {
    ...buildSaveHeader(start, game),
    version: 2 as const,
    commands,
    projectedGame: ruleStateJson(game),
  };
}

type CompactInput = ReturnType<typeof prepareCompactQuestSave>;

function compactDraft({ projectedGame, ...entry }: CompactInput) {
  return {
    ...entry,
    snapshot: JSON.parse(projectedGame) as unknown,
    stateDigest: digestRuleStateJson(projectedGame),
  };
}

/** 页面退出时只能同步暂存。草稿未经回放，不得当作已验证存档或可执行状态。 */
export function captureQuestRecoveryDraft(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
) {
  return compactDraft(prepareCompactQuestSave(start, commands, game));
}

export function createCompactQuestSave(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
  sources: CoreQuestSources,
): QuestSaveV2 {
  return verifyCompactQuestSave(prepareCompactQuestSave(start, commands, game), sources);
}

/** 即使输入来自当前页面，正式写入前也重放全部命令，逐字比较规范化规则态。 */
export function verifyCompactQuestSave(
  input: CompactInput,
  sources: CoreQuestSources,
): QuestSaveV2 {
  return checkedCompactSave(input, sources).save;
}

function checkedCompactSave(
  input: CompactInput,
  sources: CoreQuestSources,
  observe?: ReplayObserver,
) {
  const { projectedGame } = input;
  const draft = compactDraft(input);
  const save = questSaveV2Schema.parse(draft);
  validateSaveMetadataRanges(save);
  const commands = replayCommands(save.commands);
  const restored = replayQuestLog(save.start, commands, sources, false, false, false, observe);
  if (save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {}))
    throw new Error("战役等级与任务入口及命令日志不一致，未保存");
  if (ruleStateJson(restored.game) !== projectedGame)
    throw new Error("当前状态与任务入口及命令日志不一致，未保存");
  return { save, commands, game: restored.game };
}

// 只对已完整验真的原日志取前缀。兼容计数只涵盖副本中已有的命令，不延伸到未来新决策。
function recoveryStart(start: QuestStart, count: number): QuestStart {
  const prefix = { ...start };
  for (const key of ["legacyCardReviewCommandCount", "legacyWealdTargetCommandCount"] as const) {
    if ((prefix[key] ?? 0) > count) prefix[key] = count;
  }
  for (const key of [
    "coreMonsterHeaderRules",
    "collectorPlacementRules",
    "fanaticRules",
    "shufflingHorrorRules",
    "darkestMidBossResolution",
    "ancestorReplicationRules",
    "deepHorrorsRules",
  ] as const) {
    const policy = prefix[key];
    if (typeof policy === "object" && policy.legacyCommandCount > count)
      prefix[key] = { legacyCommandCount: count };
  }
  return prefix;
}

/** 只导出本战开局或当前任务抽牌前的副本。既不接收外部步数，也不直接还原快照。 */
export function createQuestRecoveryCopy(
  input: CompactInput,
  sources: CoreQuestSources,
  kind: "battle" | "beforeQuest",
): QuestSaveV2 {
  let point: { step: number; game: GameState } | undefined;
  let opening = false;
  const { save, commands, game } = checkedCompactSave(input, sources, (index, command, before) => {
    if (kind === "battle") {
      // 最终战形态间保留上一场的英雄和战斗对象，以实际开战命令区分三场。
      if (opening && before.battle?.encounter) point = { step: index, game: before };
      opening =
        command.type === "startBattle" ||
        (command.type === "deployFinalBattleForm" && command.startBattle === true);
      if (opening || command.type === "finishDungeonBattle") point = undefined;
    } else if (command.type === "offerNextQuest" || command.type === "enterDarkestDungeon") {
      point = { step: index, game: before };
    }
  });
  if (
    !point ||
    point.step < 1 ||
    (kind === "battle"
      ? !game.battle?.encounter
      : kind !== "beforeQuest" ||
        !game.dungeon?.pending?.id.startsWith("hamlet-next-quest:") ||
        point.step !== commands.length - 1 ||
        point.game.dungeon?.phase !== "inHamlet" ||
        point.game.dungeon.pending)
  )
    throw new Error("当前进度没有可单独导出的恢复节点");
  // 从相同的入口再次严格回放前缀，逐字核对整局回放在该点得到的规则状态。
  return createCompactQuestSave(
    recoveryStart(save.start, point.step),
    commands.slice(0, point.step),
    point.game,
    sources,
  );
}

export function loadQuestSave(
  input: unknown,
  sources: CoreQuestSources,
  previousSources?: CoreQuestSources | readonly CoreQuestSources[],
  progress?: ReplayProgress,
) {
  const parsed = questSaveSchema.safeParse(input);
  if (!parsed.success) throw new Error("存档格式、版本或命令参数不受支持");
  const skillSources = new Map(
    sources.catalog.skills.flatMap((card) =>
      "source" in card ? [[card.id, card.source] as const] : [],
    ),
  );
  const save = migrateLegacyCardIds(parsed.data, skillSources, () => {}) as QuestSave;
  if (!basicQuestEnabledForContentPacks(save.start.questId, save.start.contentPacks))
    throw new Error("存档任务与开局内容包不一致");
  const commands = replayCommands(save.commands);
  const coreHeaders = save.start.coreMonsterHeaderRules ?? { legacyCommandCount: commands.length };
  const collectorPlacement = save.start.collectorPlacementRules ?? {
    legacyCommandCount: commands.length,
  };
  if (
    typeof collectorPlacement === "object" &&
    collectorPlacement.legacyCommandCount > commands.length
  )
    throw new Error("旧 Collect All 口径的命令范围超出日志");
  const fanaticRules = save.start.fanaticRules ?? { legacyCommandCount: commands.length };
  if (typeof fanaticRules === "object" && fanaticRules.legacyCommandCount > commands.length)
    throw new Error("旧 Fanatic 口径的命令范围超出日志");
  const shufflingHorrorRules = save.start.shufflingHorrorRules ?? {
    legacyCommandCount: commands.length,
  };
  const darkestMidBossResolution = save.start.darkestMidBossResolution ?? {
    legacyCommandCount: commands.length,
  };
  const ancestorReplicationRules = save.start.ancestorReplicationRules ?? {
    legacyCommandCount: commands.length,
  };
  if (
    typeof ancestorReplicationRules === "object" &&
    ancestorReplicationRules.legacyCommandCount > commands.length
  )
    throw new Error("旧 Ancestor 复制术命令范围超出日志");
  if (
    typeof darkestMidBossResolution === "object" &&
    darkestMidBossResolution.legacyCommandCount > commands.length
  )
    throw new Error("旧最暗中途 Boss 结算的命令范围超出日志");
  if (
    typeof shufflingHorrorRules === "object" &&
    shufflingHorrorRules.legacyCommandCount > save.commands.length
  )
    throw new Error("旧 Shuffling Horror 口径的命令范围超出日志");
  if (typeof coreHeaders === "object" && coreHeaders.legacyCommandCount > commands.length)
    throw new Error("旧怪物属性口径的命令范围超出日志");
  if ((save.start.legacyCardReviewCommandCount ?? 0) > commands.length)
    throw new Error("旧卡牌口径的命令范围超出日志");
  const weald = save.start.contentPacks?.includes("weald") === true;
  const legacyWealdCount = save.start.legacyWealdTargetCommandCount;
  if (legacyWealdCount !== undefined && (!weald || legacyWealdCount > commands.length))
    throw new Error("旧 Weald 目标数口径的命令范围与日志不一致");
  const start = {
    ...save.start,
    coreMonsterHeaderRules: coreHeaders,
    collectorPlacementRules: collectorPlacement,
    fanaticRules,
    shufflingHorrorRules,
    darkestMidBossResolution,
    ancestorReplicationRules,
    ...(save.start.contentPacks?.includes("cove") && !save.start.deepHorrorsRules
      ? { deepHorrorsRules: { legacyCommandCount: commands.length } }
      : {}),
  };
  const { previousDisruptionDeck, beforeCarrion, beforeArmy, entryResolveTest, ...current } =
    replayQuestLog(start, commands, sources, false, false, false, undefined, progress);
  const restored = save.start.deepHorrorsRules
    ? current
    : { ...current, game: withoutDeepHorrorsKills(current.game) };
  const previousDeployment = () => {
    const d = restored.game.dungeon;
    const priorChoice = d && previousUnpayableObjective(d);
    if (d && priorChoice) return { ...restored.game, dungeon: { ...d, pending: priorChoice } };
    // 旧档曾把开局补给后的先知意志检定误接到尚未掷出的走廊骰。
    // 从入口按原逻辑完整回放，不根据外部快照补字段。核验通过后返回修复后的规则态。
    if (entryResolveTest && d?.position === "S" && !d.exploration && !restored.game.battle) {
      try {
        const old = replayQuestLog(start, commands, sources, false, false, true).game;
        if (
          old.dungeon?.pressureSource === "exploration" &&
          !old.dungeon.exploration &&
          (old.dungeon.phase === "awaitingHazards" ||
            old.dungeon.replacementResume === "exploration" ||
            old.dungeon.campaignFailure)
        ) {
          return save.start.deepHorrorsRules ? old : withoutDeepHorrorsKills(old);
        }
      } catch {
        // 修复后才合法的后续命令不应被当作旧版停点。
      }
    }
    // 旧版在中途首领战胜利后把专属房间追加到普通弃牌末尾，随后无法回村。
    // 只接受按同一任务部署计划和回放原序生成的快照，不采信存档提供的房号。
    const plan = d?.darkest?.bossEncounterPlan;
    if (plan && d?.bossQuestVictory && !d.hamletReturn && d.roomCards && !d.roomCards.active) {
      const rooms = d.roomCards;
      return {
        ...restored.game,
        dungeon: {
          ...d,
          roomCards: { ...rooms, discard: [...(rooms.discard ?? []), plan.roomCardId] },
        },
      };
    }
    if (beforeArmy && d?.monsterPool?.active) {
      const old = previousBreakThemDeployment(beforeArmy);
      if (old?.roomCards && old.monsterPool?.active?.monsters.length === 1)
        return {
          ...restored.game,
          dungeon: { ...d, monsterPool: old.monsterPool, roomCards: old.roomCards },
        };
    }
    if (beforeCarrion && d?.monsterPool?.active) {
      const pool = previousCarrionPool(beforeCarrion);
      if (pool?.active) return { ...restored.game, dungeon: { ...d, monsterPool: pool } };
    }
    return legacyDisruptionProjection(restored.game, previousDisruptionDeck);
  };
  if (
    save.campaignLevel !== undefined &&
    save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {})
  )
    throw new Error("存档声明的战役等级与回放不一致；未替换当前进度");
  if (save.version === 2) {
    const snapshot = canonicalJson(save.snapshot);
    let projected = ruleStateJson(restored.game);
    if (snapshot !== projected) {
      const legacy = previousDeployment();
      if (legacy) projected = ruleStateJson(legacy);
    }
    if (snapshot !== projected || save.stateDigest !== digestRuleStateJson(projected))
      throw new Error("存档快照与回放不一致，或游戏数据版本已变化；未替换当前进度");
    return { ...current, start, commands };
  }
  const restoredKey = canonicalReplay(restored.game, false);
  const snapshot = upgradeWarrensRoomMetadata(save.snapshot);
  let snapshotKey = canonical(upgradeFallenHeroSnapshot(snapshot, restored.game));
  if (snapshotKey !== restoredKey) {
    const legacy = previousDeployment();
    if (legacy && snapshotKey === canonicalReplay(legacy, false)) snapshotKey = restoredKey;
  }
  if (
    snapshotKey !== restoredKey &&
    snapshotKey === canonical(withoutWebMonsterPages(restored.game))
  )
    snapshotKey = restoredKey;
  if (restoredKey !== snapshotKey && save.start.questId === "quest:p019") {
    const previousGame = save.snapshot as GameState | null;
    const previousDungeon = previousGame?.dungeon;
    const oldSetup =
      previousDungeon?.campaignLevel === undefined &&
      previousDungeon?.explorationSetup?.dungeonLevel === 3;
    const oldPlan =
      commands.some((c) => c.type === "establishImminentThreat") &&
      canonical(previousDungeon?.faceTheThreatEmbarkPlan) !==
        canonical(restored.game.dungeon?.faceTheThreatEmbarkPlan);
    if (oldSetup || oldPlan) {
      try {
        const legacy = replayQuestLog(start, commands, sources, oldSetup, oldPlan).game;
        const d = legacy.dungeon!;
        const upgraded: GameState = {
          ...legacy,
          dungeon: {
            ...d,
            ...(oldSetup
              ? { campaignLevel: 1, explorationSetup: { ...d.explorationSetup!, dungeonLevel: 1 } }
              : {}),
            ...(oldPlan
              ? { faceTheThreatEmbarkPlan: restored.game.dungeon!.faceTheThreatEmbarkPlan }
              : {}),
          },
        };
        if (
          canonicalReplay(legacy, false) === canonical(snapshot) &&
          canonicalReplay(upgraded, false) === restoredKey
        ) {
          snapshotKey = restoredKey;
        }
      } catch {
        /* 无法严格重放的旧日志继续拒绝或尝试可信旧目录。 */
      }
    }
  }
  if (restoredKey !== snapshotKey) {
    if (!previousSources)
      throw new Error("存档快照与回放不一致，或游戏数据版本已变化；未替换当前进度");
    // 仅由调用方提供可信旧目录；先完整验证旧快照，再允许目录字段更新。
    // 玩家状态、牌池、待选、RNG和命令结果仍须与新目录回放逐项一致。
    const candidates = Array.isArray(previousSources) ? previousSources : [previousSources];
    let previous: GameState | undefined;
    for (const candidate of candidates) {
      try {
        const previousGame = loadQuestSave(input, candidate).game;
        previous = save.start.deepHorrorsRules
          ? previousGame
          : withoutDeepHorrorsKills(previousGame);
        break;
      } catch {
        // 每个固定旧目录均独立严格验证，不使用存档携带的数据作来源。
      }
    }
    if (!previous) throw new Error("存档与可信旧目录回放不一致；未替换当前进度");
    const oldPreparation = previous.dungeon?.replacementPreparation;
    const newPreparation = restored.game.dungeon?.replacementPreparation;
    const upgraded = {
      ...previous,
      ...(previous.dungeon && restored.game.dungeon
        ? {
            dungeon: {
              ...previous.dungeon,
              battleCatalog: restored.game.dungeon.battleCatalog,
              ...(oldPreparation?.stage === "hero" &&
              newPreparation?.stage === "hero" &&
              oldPreparation.choice.options.every((option) =>
                newPreparation.choice.options.some(
                  (current) => canonical(option) === canonical(current),
                ),
              )
                ? {
                    replacementPreparation: {
                      ...oldPreparation,
                      choice: {
                        ...oldPreparation.choice,
                        options: newPreparation.choice.options,
                      },
                    },
                  }
                : {}),
            },
          }
        : {}),
      ...(previous.battle && restored.game.battle
        ? {
            battle: {
              ...previous.battle,
              heroStats: restored.game.battle.heroStats,
              skills: restored.game.battle.skills,
              ...(onlyAddedApprovedMonsterCards(previous, restored.game)
                ? { monsters: restored.game.battle.monsters! }
                : {}),
            },
          }
        : {}),
    };
    if (canonical(upgraded) !== canonical(restored.game))
      throw new Error("旧存档的目录更新改变了游戏结果；未替换当前进度");
  }
  return { ...current, start, commands };
}
