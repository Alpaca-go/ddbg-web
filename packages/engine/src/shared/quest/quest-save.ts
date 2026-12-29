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
import { createCoreDungeonQuest } from "../dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import { readCampaignLevel } from "../hamlet/hamlet-campaign";
import { readRevealedInitiative } from "../dungeon/encounter";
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

function replay(...args: Parameters<typeof replayCommandsFromStart>) {
  return withReplayCardValidation(() => replayCommandsFromStart(...args));
}

/** 旧快照没有击杀字段。只剥离从完整战斗日志重算出的新增计数。 */
function withoutDeepHorrorsKills(game: GameState): GameState {
  if (game.dungeon?.coveUcaMajorKills === undefined) return game;
  const { coveUcaMajorKills, ...dungeon } = game.dungeon;
  void coveUcaMajorKills;
  return { ...game, dungeon };
}

function replayCommandsFromStart(
  start: QuestStart,
  commands: readonly Command[],
  sources: CoreQuestSources,
  legacyFaceSetup = false,
  legacyFacePlan = false,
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
  let revealedInitiative: ReturnType<typeof readRevealedInitiative> = [];
  for (const [index, command] of commands.entries()) {
    const oldPlan = game.dungeon?.faceTheThreatEmbarkPlan;
    const legacyWealdTargets = index < (legacyWealdCount ?? 0);
    const historicalCoreMonsterHeaders = index < (legacyHeaderCount ?? 0);
    // 旧日志中已生成的摘要和奖励不得追溯更改，尚未结算的远征保留回放所得的全部击杀。
    const oldSummary =
      index < oldSummaries &&
      command.type === "summarizeDungeonQuest" &&
      isDeepHorrors(game.dungeon?.questDistribution?.questId);
    const result = applyCommand(
      oldSummary ? { ...withoutDeepHorrorsKills(game), legacyDeepHorrorsSummary: true } : game,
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
    game = result.state;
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
    revealedInitiative = game.battle?.encounter
      ? readRevealedInitiative(revealedInitiative, events)
      : [];
  }
  return { game, events, revealedInitiative };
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
  const restored = replay(save.start, replayCommands(save.commands), sources);
  if (save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {}))
    throw new Error("战役等级与任务入口及命令日志不一致，未保存");
  if (canonical(restored.game) !== canonical(save.snapshot))
    throw new Error("当前状态与任务入口及命令日志不一致，未保存");
  return save;
}

/**
 * v2 紧凑规则态存档：仅序列化核心规则态投影（剥离静态卡表目录与中文 UI 文案）
 * 并附带 SHA-256 摘要，避免文案润色或目录扩充破坏旧档，同时保持严格防篡改。
 */
export function createCompactQuestSave(
  start: QuestStart,
  commands: readonly Command[],
  game: GameState,
  sources: CoreQuestSources,
): QuestSaveV2 {
  const header = buildSaveHeader(start, game);
  const projectedGame = ruleStateJson(game);
  const save = questSaveV2Schema.parse({
    ...header,
    version: 2,
    commands,
    snapshot: JSON.parse(projectedGame),
    stateDigest: digestRuleStateJson(projectedGame),
  });
  validateSaveMetadataRanges(save);
  const restored = replay(save.start, replayCommands(save.commands), sources);
  if (save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {}))
    throw new Error("战役等级与任务入口及命令日志不一致，未保存");
  if (ruleStateJson(restored.game) !== projectedGame)
    throw new Error("当前状态与任务入口及命令日志不一致，未保存");
  return save;
}
export function loadQuestSave(
  input: unknown,
  sources: CoreQuestSources,
  previousSources?: CoreQuestSources | readonly CoreQuestSources[],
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
  const current = replay(start, commands, sources);
  const restored = save.start.deepHorrorsRules
    ? current
    : { ...current, game: withoutDeepHorrorsKills(current.game) };
  if (
    save.campaignLevel !== undefined &&
    save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {})
  )
    throw new Error("存档声明的战役等级与回放不一致；未替换当前进度");
  if (save.version === 2) {
    const projected = ruleStateJson(restored.game);
    if (
      canonicalJson(save.snapshot) !== projected ||
      save.stateDigest !== digestRuleStateJson(projected)
    )
      throw new Error("存档快照与回放不一致，或游戏数据版本已变化；未替换当前进度");
    return { ...current, start, commands };
  }
  const restoredKey = canonicalReplay(restored.game, false);
  const snapshot = upgradeWarrensRoomMetadata(save.snapshot);
  let snapshotKey = canonical(upgradeFallenHeroSnapshot(snapshot, restored.game));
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
        const legacy = replay(start, commands, sources, oldSetup, oldPlan).game;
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
