import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../data/src/warrens/rooms/stygian-rooms";
import { ensureShriekerIBossScriptRegistered } from "../../weald/bosses/shrieker/shrieker-i";
import { nextExpeditionLocationDecks } from "../../shared/hamlet/hamlet-location-embark";
import { ensurePounderIBossScriptRegistered } from "../../weald/bosses/pounder/pounder-i";
import {
  actAdvanceLocationThreatDrawBlocked,
  expansionBossDefeatsForActAdvance,
  locationThreatPool,
  useLocationThreatPoolOnActAdvance,
} from "./location-threat-pool";
import { ensureBossScriptsForPacks } from "../../shared/core/boss-registration";
import { requireFaceTheThreatEmbarkPlanForSandbox } from "./face-the-threat-embark-runtime";
import {
  readBasicQuest,
  type CampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/reject-battle-command";
import { readCampaignLevel } from "../../shared/hamlet/campaign-level";
import { createRng } from "../../shared/core/rng";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { applyActiveBossThreatToDungeon } from "./active-boss-threat";
import { ensureCoreBossScriptsRegistered } from "./boss-scripts";
import { getBossScript } from "./registry";
import {
  coveBossIdentityForScriptId,
  imminentThreatPoolForCampaign,
  resolveScriptIdForDescriptionCard,
  ruinsBossIdentityForScriptId,
  unregisteredImminentThreatHold,
  warrensBossIdentityForDescriptionCard,
  wealdBossIdentityForScriptId,
  type CoveBossIdentity,
  type RuinsBossIdentity,
  type WealdBossIdentity,
} from "./threat-description-catalog";
import { readActiveBossThreatScriptId } from "./threat-campaign";
import type { BossScriptId } from "./types";
import { warrensBossExpeditionRegion } from "../../warrens/quests/campaign-expedition";

export type EstablishImminentThreatCommand = {
  readonly type: "establishImminentThreat";
  readonly locationBosses?: true | undefined;
  readonly locationSources?: true | undefined;
  readonly pounderDungeonThreats?: true | undefined;
  readonly pounderHamletThreats?: true | undefined;
  readonly pounderBossBattles?: true | undefined;
  readonly shriekerBossBattles?: true | undefined;
  readonly wealdHigherBosses?: true | undefined;
  readonly coveHigherBosses?: true | undefined;
  readonly warrensLevelOneBosses?: true | undefined;
  readonly warrensVvulfI?: true | undefined;
};

export type DrawImminentThreatAfterActAdvanceCommand = {
  readonly type: "drawImminentThreatAfterActAdvance";
};

export type ImminentThreatCommand =
  EstablishImminentThreatCommand | DrawImminentThreatAfterActAdvanceCommand;

/**
 * 只读判断当前战役是否处于首趟出征且尚未抽取初始迫近威胁。
 * 多包首次抽 2 选 1（`initialQuestDrawMode`）会把未选中的 1 张初始任务记入 `discardedQuests`，不应误判为老战役。
 */
export function needsInitialImminentThreat(d: DungeonState): boolean {
  const maxInitialDiscards = d.initialQuestDrawMode ? 1 : 0;
  const region = readBasicQuest(d.questDistribution)?.expeditionRegion;
  const expansionCampaignStart =
    d.initialQuestDrawMode !== undefined &&
    (region === "weald" || region === "cove" || region === "warrens");
  const warrensCampaignStart =
    d.warrensLevelOneQuests !== undefined &&
    (region === "warrens" ||
      (d.initialQuestDrawMode !== undefined && (region === "cove" || region === "weald")));
  return (
    d.phase === "awaitingProvisions" &&
    d.position === "S" &&
    (d.campaignLevel ?? 1) === 1 &&
    (region === "ruins" || warrensCampaignStart || expansionCampaignStart) &&
    !d.activeBossThreatScriptId &&
    !d.imminentThreatDescriptionCardId &&
    !d.startingProvisionChoices?.length &&
    !d.defeatedRuinsBossIdentities?.length &&
    (d.discardedQuests?.length ?? 0) <= maxInitialDiscards &&
    !d.hamletMemory &&
    !d.hamlet
  );
}

function shuffleWithRng(
  cards: readonly string[],
  rng: { next: () => number },
): {
  readonly deck: string[];
  readonly draws: number;
} {
  const deck = [...cards];
  let draws = 0;
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    draws++;
  }
  return { deck, draws };
}

function drawOne(
  pool: readonly string[],
  rng: { next: () => number },
): {
  readonly cardId: string;
  readonly rngDraws: number;
} {
  if (pool.length === 1) return { cardId: pool[0]!, rngDraws: 0 };
  const { deck, draws } = shuffleWithRng(pool, rng);
  return { cardId: deck[0]!, rngDraws: draws };
}

function appendDefeatedRuinsBoss(
  d: DungeonState,
  identity: RuinsBossIdentity,
): readonly RuinsBossIdentity[] {
  const prev = d.defeatedRuinsBossIdentities ?? [];
  if (prev.includes(identity)) return prev;
  return [...prev, identity];
}

export function recordRuinsBossDefeatOnThreatCleared(
  d: DungeonState,
  clearedScriptId: BossScriptId,
): DungeonState {
  const identity = ruinsBossIdentityForScriptId(clearedScriptId);
  if (!identity) return d;
  return { ...d, defeatedRuinsBossIdentities: appendDefeatedRuinsBoss(d, identity) };
}

function appendDefeatedLocationBoss<T extends string>(
  prev: readonly T[] | undefined,
  identity: T,
): readonly T[] {
  const list = prev ?? [];
  if (list.includes(identity)) return list;
  return [...list, identity];
}

/** 清除迫近威胁后按地点记录 Boss 击败。 */
export function recordLocationBossDefeatsOnThreatCleared(
  d: DungeonState,
  clearedScriptId: BossScriptId,
): DungeonState {
  let next = recordRuinsBossDefeatOnThreatCleared(d, clearedScriptId);
  if (!d.locationBossThreats) return next;
  const weald: WealdBossIdentity | undefined = wealdBossIdentityForScriptId(clearedScriptId);
  if (weald) {
    next = {
      ...next,
      defeatedWealdBossIdentities: appendDefeatedLocationBoss(
        next.defeatedWealdBossIdentities,
        weald,
      ),
    };
  }
  const cove: CoveBossIdentity | undefined = coveBossIdentityForScriptId(clearedScriptId);
  if (cove) {
    next = {
      ...next,
      defeatedCoveBossIdentities: appendDefeatedLocationBoss(next.defeatedCoveBossIdentities, cove),
    };
  }
  const description = next.imminentThreatDescriptionCardId;
  const warrens =
    next.bossExpeditionRegion === "warrens" &&
    description &&
    resolveScriptIdForDescriptionCard(description, next.contentPacks) === clearedScriptId
      ? warrensBossIdentityForDescriptionCard(description)
      : undefined;
  if (warrens) {
    next = {
      ...next,
      defeatedWarrensBossIdentities: appendDefeatedLocationBoss(
        next.defeatedWarrensBossIdentities,
        warrens,
      ),
    };
  }
  return next;
}

function applyImminentThreatDraw(
  state: GameState,
  pool: readonly string[],
  rulesRef: string,
): ApplyResult {
  const d = state.dungeon!;
  if (!pool.length)
    return rejectBattleCommand(state, "迫近威胁抽牌池为空（已击败全部 Ruins Boss？）");
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const { cardId, rngDraws } = drawOne(pool, rng);
  const cursor = d.cursor + rngDraws;
  if (d.shriekerBossBattles) ensureShriekerIBossScriptRegistered();
  if (d.pounderDungeonThreats) ensurePounderIBossScriptRegistered();
  if (
    d.wealdHigherBosses ||
    d.warrensSwinePrinceII ||
    d.warrensSwinePrinceIII ||
    d.warrensFleshII ||
    d.warrensFleshIII ||
    d.warrensVvulfII ||
    d.warrensVvulfIII ||
    d.contentPacks?.includes("cove")
  ) {
    ensureBossScriptsForPacks(d.contentPacks);
  }
  const scriptId = resolveScriptIdForDescriptionCard(
    cardId,
    d.contentPacks,
    d.pounderDungeonThreats,
    d.shriekerBossBattles,
    d.wealdHigherBosses,
  );
  ensureCoreBossScriptsRegistered();
  if (d.locationBossThreats) ensureBossScriptsForPacks(d.contentPacks);
  const registered = scriptId && getBossScript(scriptId);
  let dungeon: DungeonState = {
    ...d,
    cursor,
    imminentThreatDescriptionCardId: cardId,
    ...(registered
      ? {}
      : { unregisteredImminentThreatHold: unregisteredImminentThreatHold(cardId) }),
  };
  if (registered && scriptId) {
    dungeon = applyActiveBossThreatToDungeon(dungeon, scriptId);
    const { unregisteredImminentThreatHold: _hold, ...withoutHold } = dungeon;
    void _hold;
    dungeon = withoutHold;
  } else {
    const { activeBossThreatScriptId: _active, ...base } = dungeon;
    void _active;
    dungeon = base;
    if (dungeon.hamlet) {
      dungeon = {
        ...dungeon,
        hamlet: applyActiveBossThreatToDungeon(dungeon, null).hamlet!,
      };
    }
  }
  const scriptNote = registered
    ? `→ 脚本 ${scriptId}，村庄 / 地牢被动已挂接`
    : `→ ${unregisteredImminentThreatHold(cardId)}`;
  return {
    state: { ...state, dungeon },
    events: [
      {
        type: "dungeonUpdated",
        ...(registered && { report: { kind: "threat" as const, name: registered.displayName } }),
        message: `迫近威胁：抽 ${cardId}（${rulesRef}）${scriptNote}`,
      },
    ],
  };
}

export function establishImminentThreat(
  state: GameState,
  command: EstablishImminentThreatCommand,
): ApplyResult {
  if (command.locationSources && !command.locationBosses)
    return rejectBattleCommand(state, "地点出征来源须同时启用完整地点威胁池");
  if (state.battle) return rejectBattleCommand(state, "战斗进行中不能定威胁");
  const d = state.dungeon;
  if (!d) return rejectBattleCommand(state, "缺少战役状态，不能定威胁");
  if (command.warrensVvulfI && !command.warrensLevelOneBosses)
    return rejectBattleCommand(state, "Vvulf I 需要正式 Warrens I 级威胁牌池");
  if (
    command.warrensLevelOneBosses &&
    (!command.locationBosses ||
      !command.locationSources ||
      !d.warrensLevelOneQuests ||
      !d.contentPacks?.includes("warrens") ||
      (d.mode === "stygian" && d.warrensStygianRoomRules !== WARRENS_STYGIAN_ROOM_RULES))
  )
    return rejectBattleCommand(state, "Warrens I 级威胁需要已启用的正式任务池与地点来源");
  if (
    command.shriekerBossBattles &&
    (!command.locationBosses || !command.locationSources || !d.contentPacks?.includes("weald"))
  )
    return rejectBattleCommand(state, "Shrieker I 需要完整 Weald 来源");
  if (command.pounderBossBattles && !command.pounderHamletThreats)
    return rejectBattleCommand(state, "Pounder Boss 战斗版本须同时启用两段威胁版本");
  if (
    command.pounderBossBattles &&
    (!d.contentPacks?.includes("weald") ||
      (d.questDistribution?.questId === "quest:p019" &&
        d.faceTheThreatEmbarkPlan?.roomPlacement !== "edgeRooms"))
  )
    return rejectBattleCommand(
      state,
      "Pounder Boss 版本需要 Weald 包；p019 开局须先布置边缘房代币",
    );
  if (command.pounderHamletThreats && !command.pounderDungeonThreats)
    return rejectBattleCommand(state, "Pounder 村庄威胁版本须同时启用地牢威胁版本");
  if (
    command.pounderDungeonThreats &&
    (!command.locationSources ||
      !command.locationBosses ||
      (d.mode === "stygian" && !command.pounderBossBattles) ||
      (d.questDistribution?.questId === "quest:p019" && !command.pounderBossBattles))
  )
    return rejectBattleCommand(
      state,
      "Pounder 地牢威胁试验须启用完整地点来源与核准 Boss 出征版本；Stygian 仅接受完整生产命令",
    );
  if (
    command.wealdHigherBosses &&
    (!command.locationSources ||
      !command.locationBosses ||
      !command.shriekerBossBattles ||
      !command.pounderBossBattles)
  )
    return rejectBattleCommand(state, "Weald 高等级版本需要完整地点与 Boss 版本");
  if (readActiveBossThreatScriptId(d))
    return rejectBattleCommand(state, "已有激活迫近威胁；请先击败 Boss 或清除后再定威胁");
  if (d.imminentThreatDescriptionCardId)
    return rejectBattleCommand(
      state,
      "战役已确定过迫近威胁；升幕请用 drawImminentThreatAfterActAdvance",
    );
  const level = readCampaignLevel(d);
  if (level !== 1) return rejectBattleCommand(state, "战役开局定威胁须为战役 I 级（spec §2.4）");
  const campaign = command.warrensLevelOneBosses
    ? {
        ...d,
        warrensLevelOneBosses: true as const,
        ...(command.warrensVvulfI ? { warrensVvulfI: true as const } : {}),
      }
    : d;
  let pool: readonly string[];
  try {
    pool = command.locationBosses
      ? locationThreatPool(campaign, 1)
      : imminentThreatPoolForCampaign(1, []);
  } catch (error) {
    return rejectBattleCommand(state, error instanceof Error ? error.message : "地点威胁来源无效");
  }
  const result = applyImminentThreatDraw(
    command.locationBosses
      ? {
          ...state,
          dungeon: {
            ...campaign,
            locationBossThreats: true,
            ...(command.locationSources ? { bossLocationSources: true } : {}),
            ...(command.wealdHigherBosses ? { wealdHigherBosses: true } : {}),
            ...(command.pounderDungeonThreats ? { pounderDungeonThreats: true } : {}),
            ...(command.pounderHamletThreats ? { pounderHamletThreats: true } : {}),
            ...(command.shriekerBossBattles ? { shriekerBossBattles: true } : {}),
            ...(command.pounderBossBattles ? { pounderBossBattles: true } : {}),
          },
        }
      : state,
    pool,
    command.locationBosses
      ? "地点扩展：混洗已选地点的 I 级 Boss 描述卡"
      : "spec §2.4 洗 4 张 I 级 Ruins Boss 描述卡抽 1 张",
  );
  let next = result.state.dungeon!;
  const coveBossOnP019 =
    next.activeBossThreatScriptId?.startsWith("boss:cove:") && next.contentPacks?.includes("cove");
  const warrensBossOnP019 = warrensBossExpeditionRegion(next, d.questDistribution?.questId ?? "");
  if (
    command.locationSources &&
    (next.activeBossThreatScriptId === "boss:weald:hag:1" ||
      (command.shriekerBossBattles && next.activeBossThreatScriptId === "boss:weald:shrieker:1") ||
      (command.pounderBossBattles &&
        next.activeBossThreatScriptId === "boss:weald:brigandPounder:1") ||
      coveBossOnP019 ||
      warrensBossOnP019) &&
    d.questDistribution?.questId === "quest:p019"
  ) {
    const bossExpeditionRegion = warrensBossOnP019 ?? (coveBossOnP019 ? "cove" : "weald");
    if (d.phase !== "awaitingProvisions")
      return rejectBattleCommand(state, "Boss 地点来源只能在 p019 开局补给前重建");
    try {
      const decks = nextExpeditionLocationDecks(next, "quest:p019");
      if (!decks) return rejectBattleCommand(state, `${bossExpeditionRegion} Boss 缺少地点来源`);
      next = { ...next, ...decks, bossExpeditionRegion };
    } catch (error) {
      return rejectBattleCommand(
        state,
        error instanceof Error ? error.message : "Boss 地点来源无效",
      );
    }
  }
  if (
    d.phase === "awaitingProvisions" &&
    d.questDistribution?.questId === "quest:p019" &&
    d.faceTheThreatEmbarkPlan &&
    next.activeBossThreatScriptId
  ) {
    return {
      ...result,
      state: {
        ...result.state,
        dungeon: {
          ...next,
          faceTheThreatEmbarkPlan: {
            ...d.faceTheThreatEmbarkPlan,
            ...requireFaceTheThreatEmbarkPlanForSandbox(next),
          },
        },
      },
    };
  }
  return { ...result, state: { ...result.state, dungeon: next } };
}

export function drawImminentThreatAfterActAdvance(
  state: GameState,
  command: DrawImminentThreatAfterActAdvanceCommand,
): ApplyResult {
  void command;
  if (state.battle) return rejectBattleCommand(state, "战斗进行中不能抽迫近威胁");
  const d = state.dungeon;
  if (!d) return rejectBattleCommand(state, "缺少战役状态");
  if (readActiveBossThreatScriptId(d))
    return rejectBattleCommand(state, "当前仍有激活迫近威胁；须在 Boss 被击败后升幕再抽");
  const level = readCampaignLevel(d);
  if (level < 2)
    return rejectBattleCommand(state, "升幕抽迫近威胁须战役 II 级及以上；完整升幕步骤仍待接");
  if (actAdvanceLocationThreatDrawBlocked(d, level))
    return rejectBattleCommand(state, "Weald II／III 级 Boss 描述来源及升幕尚未核准接通");
  const defeated = d.defeatedRuinsBossIdentities ?? [];
  const expansionDefeats = expansionBossDefeatsForActAdvance(d);
  if (defeated.length + expansionDefeats !== level - 1)
    return rejectBattleCommand(
      state,
      useLocationThreatPoolOnActAdvance(d)
        ? `升幕抽牌需已击败 ${level - 1} 个战役 Boss（遗迹与已选地点合计；当前遗迹 ${defeated.length}、扩展 ${expansionDefeats}）`
        : `升幕抽牌需已击败 ${level - 1} 个 Ruins Boss（当前 ${defeated.length}）；击败 Boss 后由 finishDungeonBattle 记录`,
    );
  let pool: readonly string[];
  try {
    pool = useLocationThreatPoolOnActAdvance(d)
      ? locationThreatPool(d, level as CampaignLevel)
      : imminentThreatPoolForCampaign(level as CampaignLevel, defeated);
  } catch (error) {
    return rejectBattleCommand(state, error instanceof Error ? error.message : "地点威胁来源无效");
  }
  return applyImminentThreatDraw(
    state,
    pool,
    `spec §2.2 从剩余 Boss 的 ${level} 级描述卡随机抽 1 张`,
  );
}
