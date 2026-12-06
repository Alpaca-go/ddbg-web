import { withFanaticRules } from "../../core/bosses/fanatic/fanatic-rules-compat";
import { compareCodeUnits } from "../core/stable-json";
import { restoreLegacyWealdTargets } from "../../weald/monsters/weald-target-compat";
import { withCoreMonsterHeaderRules } from "../../core/monsters/core-monster-header-compat";
import { upgradeLegacyCoreBossDungeon } from "../../core/bosses/legacy-save-metadata";
import { upgradeLegacyCatalogRules } from "./legacy-catalog-rules";
import {
  legacyCoveCurioRangeInvalid,
  legacyCoveMonsterSnapshot,
  legacyCoveQuestStart,
  prepareLegacyCoveCurioReplay,
  restoreLegacyCoveCurioReplay,
  upgradeLegacyCoveQuestSnapshot,
} from "../../cove/quests/legacy-quest-save";
import { migrateLegacyCardIds } from "./legacy-card-ids";
import { DARKEST_BOSS_CATALOG_CARD_IDS } from "../../core/bosses/darkest/darkest-boss-catalog";
import { RUINS_BOSS_CATALOG_CARD_IDS } from "../../core/bosses/ruins/ruins-combat-levels";
import darkestPool from "../../../../data/normalized/corebox/darkest_monster_pool.json";
import { upgradeTrinketR127Metadata } from "../../../../data/src/core/trinkets/trinket-save-upgrade";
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
import {
  canonicalJson,
  computeRuleStateDigest,
  projectRuleStateCore,
} from "./rule-state-projection";
import { createCoreDungeonQuest } from "../dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import { readCampaignLevel } from "../hamlet/hamlet-campaign";
import { readRevealedInitiative } from "../dungeon/encounter";
import { applyCommand } from "../core/command";
import { FUNDRAISER_PROMPT } from "../dungeon/dungeon-quest";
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
            // R-231：仅兼容中文图标说明；规则键、数值、数组顺序和其他字段不变。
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

function replay(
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
  let events: readonly GameEvent[] = [];
  let revealedInitiative: ReturnType<typeof readRevealedInitiative> = [];
  for (const [index, command] of commands.entries()) {
    const oldPlan = game.dungeon?.faceTheThreatEmbarkPlan;
    const legacyWealdTargets = index < (legacyWealdCount ?? 0);
    const historicalCoreMonsterHeaders = index < (legacyHeaderCount ?? 0);
    const replayGame = prepareLegacyCoveCurioReplay(game, start, index);
    const result = applyCommand(
      replayGame,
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
    game = restoreLegacyCoveCurioReplay(game, replayGame, result.state);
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
          darkestPool.cards.some((entry) => entry.combatCardId === c.id),
      )
  );
}

/** #186的购买待选仅新增出售按钮/提示；旧快照其他字段仍须逐项匹配回放。 */
function upgradeNomadPrompt(snapshot: unknown, restored: GameState): unknown {
  const old = snapshot as GameState | null;
  const pending = old?.dungeon?.pending,
    current = restored.dungeon?.pending;
  if (
    !pending?.id.startsWith("hamlet-nomad:shop:") ||
    pending.prompt !== "游商马车I：可购买一件陈列饰品；出售继续开发（R33）" ||
    old!.dungeon!.hamlet?.nomadSold !== undefined ||
    !current ||
    current.id !== pending.id ||
    current.actorId !== pending.actorId ||
    canonical(pending.options) !==
      canonical(current.options.filter((o) => !o.id.startsWith("sell:")))
  )
    return snapshot;
  return {
    ...old,
    dungeon: {
      ...old!.dungeon!,
      pending: {
        ...pending,
        prompt: current.prompt,
        options: current.options,
      },
    },
  };
}
/** R-216：旧捐献待选只更新提示，快捷金额、ID 和其它快照字段仍严格比较。 */
function upgradeFundraiserPrompt(snapshot: unknown): unknown {
  const state = snapshot as GameState | null;
  const dungeon = state?.dungeon;
  const pending = dungeon?.pending;
  if (
    !pending?.id.startsWith("dungeon-fundraiser:") ||
    pending.prompt !==
      "Fundraiser：选择给继承人的金币；每20金币1XP，最多捐60金币，超出不再加XP（R-038）。0金币表示不捐献。"
  )
    return snapshot;
  return { ...state, dungeon: { ...dungeon, pending: { ...pending, prompt: FUNDRAISER_PROMPT } } };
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
  if (
    legacyWealdCount !== undefined &&
    (save.rulesVersion !== "core-quest-r275" || legacyWealdCount > save.commands.length)
  )
    throw new Error("旧 Weald 目标数口径的命令范围与存档版本或日志不一致，未保存");
  if (legacyCoveCurioRangeInvalid(save.start, save.commands.length))
    throw new Error("旧 Cove 奇物口径与内容包或命令范围不一致，未保存");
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
    rulesVersion: ((game.dungeon?.contentPacks ?? start.contentPacks)?.includes("weald")
      ? "core-quest-r275"
      : "core-quest-r225-r227") as QuestSave["rulesVersion"],
    campaignLevel: readCampaignLevel(game.dungeon ?? {}),
    start: questStartSchema.parse({
      ...start,
      coreMonsterHeaderRules: start.coreMonsterHeaderRules ?? "printed-v1",
      collectorPlacementRules: start.collectorPlacementRules ?? "nearest-area",
      fanaticRules: start.fanaticRules ?? "printed-immunity-and-speed",
      shufflingHorrorRules: start.shufflingHorrorRules ?? "printed-attacks",
      darkestMidBossResolution: start.darkestMidBossResolution ?? "summon-placement-and-cleanup",
      ancestorReplicationRules: start.ancestorReplicationRules ?? "printed-attacks",
      ...(game.dungeon?.initialQuestDrawMode
        ? { initialQuestDrawMode: game.dungeon.initialQuestDrawMode }
        : {}),
      ...(game.dungeon?.contentPacks ? { contentPacks: game.dungeon.contentPacks } : {}),
      ...(stygianRoomRules ? { stygianRoomRules } : {}),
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
  const projectedGame = projectRuleStateCore(game);
  const save = questSaveV2Schema.parse({
    ...header,
    version: 2,
    commands,
    snapshot: projectedGame,
    stateDigest: computeRuleStateDigest(game),
  });
  validateSaveMetadataRanges(save);
  const restored = replay(save.start, replayCommands(save.commands), sources);
  if (save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {}))
    throw new Error("战役等级与任务入口及命令日志不一致，未保存");
  const restoredProjected = projectRuleStateCore(restored.game);
  const restoredDigest = computeRuleStateDigest(restored.game);
  if (
    canonicalJson(restoredProjected) !== canonicalJson(save.snapshot) ||
    restoredDigest !== save.stateDigest
  )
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
  let oldIds = false;
  const save = migrateLegacyCardIds(parsed.data, skillSources, () => {
    oldIds = true;
  }) as QuestSave;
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
  const legacySave = save.rulesVersion === "core-quest-2026-10-14";
  if (
    (legacySave && save.start.legacyCardReviewCommandCount !== undefined) ||
    (save.start.legacyCardReviewCommandCount ?? 0) > commands.length
  )
    throw new Error("旧卡牌口径的命令范围与存档版本或日志不一致");
  const weald = save.start.contentPacks?.includes("weald") === true;
  const legacyWealdCount = save.start.legacyWealdTargetCommandCount;
  if (
    legacyWealdCount !== undefined &&
    (!weald || save.rulesVersion !== "core-quest-r275" || legacyWealdCount > commands.length)
  )
    throw new Error("旧 Weald 目标数口径的命令范围与存档版本或日志不一致");
  const mainStart = {
    ...save.start,
    coreMonsterHeaderRules: coreHeaders,
    collectorPlacementRules: collectorPlacement,
    fanaticRules,
    shufflingHorrorRules,
    darkestMidBossResolution,
    ancestorReplicationRules,
    ...(legacySave && commands.length ? { legacyCardReviewCommandCount: commands.length } : {}),
    ...(weald && save.rulesVersion !== "core-quest-r275"
      ? { legacyWealdTargetCommandCount: commands.length }
      : {}),
  };
  if (legacyCoveCurioRangeInvalid(mainStart, commands.length))
    throw new Error("旧 Cove 奇物口径与内容包或命令范围不一致，未替换当前进度");
  const start = legacyCoveQuestStart(mainStart, commands.length, save.snapshot);
  const restored = replay(start, commands, sources);
  if (
    save.campaignLevel !== undefined &&
    save.campaignLevel !== readCampaignLevel(restored.game.dungeon ?? {})
  )
    throw new Error("存档声明的战役等级与回放不一致；未替换当前进度");
  if (save.version === 2) {
    const projected = projectRuleStateCore(restored.game);
    const expectedDigest = computeRuleStateDigest(restored.game);
    if (
      canonicalJson(save.snapshot) !== canonicalJson(projected) ||
      save.stateDigest !== expectedDigest
    )
      throw new Error("存档快照与回放不一致，或游戏数据版本已变化；未替换当前进度");
    return { ...restored, start, commands };
  }
  const restoredKey = canonicalReplay(restored.game, legacySave);
  const snapshot = upgradeLegacyCoveQuestSnapshot(
    upgradeFundraiserPrompt(
      upgradeLegacyCatalogRules(
        save.snapshot,
        restored.game,
        (a, b) => canonical(a) === canonical(b),
        oldIds,
      ),
    ),
    restored.game,
  );
  let snapshotKey = canonical(
    upgradeFallenHeroSnapshot(upgradeNomadPrompt(snapshot, restored.game), restored.game),
  );
  if (restoredKey !== snapshotKey) {
    const legacyCove = legacyCoveMonsterSnapshot(restored.game, save.snapshot);
    if (legacyCove && canonicalReplay(legacyCove, legacySave) === snapshotKey)
      snapshotKey = restoredKey;
  }
  if (restoredKey !== snapshotKey)
    snapshotKey = canonical(
      upgradeFallenHeroSnapshot(
        upgradeNomadPrompt(upgradeTrinketR127Metadata(snapshot), restored.game),
        restored.game,
      ),
    );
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
        const legacySnapshot = previousDungeon
          ? {
              ...previousGame,
              dungeon: upgradeLegacyCoreBossDungeon(
                previousDungeon,
                d,
                (a, b) => canonical(a) === canonical(b),
              ),
            }
          : save.snapshot;
        // 旧日志必须先完整匹配；仅固定入口字段/占位计划可升级，玩家、待选与RNG仍逐项相等。
        if (
          canonicalReplay(legacy, legacySave) === canonical(legacySnapshot) &&
          canonicalReplay(upgraded, legacySave) === restoredKey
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
        previous = loadQuestSave(input, candidate).game;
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
  return { ...restored, start, commands };
}
