import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../data/src/warrens/rooms/stygian-rooms";
import type {
  WarrensLevelTwoQuestVersion,
  WarrensLevelThreeQuestVersion,
} from "../../../../data/src/shared/quests/basic-quests";
import type { ApplyResult, GameState } from "./command";
import { rejectBattleCommand } from "../battle/battle";
import { readRuinsActTransitionReadiness } from "../hamlet/act-transition-readiness";
import { switchExpansionActPools, switchRuinsActPools } from "../hamlet/act-transition-pools";
import { wealdLocationActAdvanceEnabled } from "../hamlet/act-transition-readiness";
import { drawImminentThreatAfterActAdvance } from "../../core/bosses/imminent-threat";
import { conditionPoolProblem } from "./conditions";
import { buildingLevelsProblem } from "../hamlet/hamlet-buildings";
import { createRng } from "./rng";
import { warrensCampaignBossesEnabled } from "../../warrens/bosses/boss-act-entry";

/** §2.2：先校验，再按威胁抽取→怪物洗牌顺序原子提交。 */
export function advanceRuinsAct(
  state: GameState,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
  warrensSwinePrinceII?: true,
  warrensFleshII?: true,
  warrensVvulfII?: true,
  warrensLevelThreeQuests?: WarrensLevelThreeQuestVersion,
  warrensSwinePrinceIII?: true,
  warrensFleshIII?: true,
  warrensVvulfIII?: true,
): ApplyResult {
  const readiness = readRuinsActTransitionReadiness(state);
  if (readiness.kind === "blocked") return rejectBattleCommand(state, readiness.reason);
  const d = state.dungeon!;
  if (
    (warrensSwinePrinceII || warrensFleshII || warrensVvulfII) &&
    (readiness.plan.toLevel !== 2 ||
      !d.locationBossThreats ||
      !d.bossLocationSources ||
      !warrensCampaignBossesEnabled(d))
  )
    return rejectBattleCommand(state, "Warrens II 级 Boss 需要已启用 Warrens Boss 的 I→II 升幕");
  if (
    warrensLevelTwoQuests &&
    (readiness.plan.toLevel !== 2 ||
      !d.warrensLevelOneQuests ||
      !d.contentPacks?.includes("warrens") ||
      (d.mode === "stygian" && d.warrensStygianRoomRules !== WARRENS_STYGIAN_ROOM_RULES))
  )
    return rejectBattleCommand(state, "Warrens II 级任务需要已启用 Warrens 正式任务的 I→II 升幕");
  if (
    (warrensSwinePrinceIII || warrensFleshIII || warrensVvulfIII) &&
    (readiness.plan.toLevel !== 3 ||
      !d.locationBossThreats ||
      !d.bossLocationSources ||
      !warrensCampaignBossesEnabled(d))
  )
    return rejectBattleCommand(state, "Warrens III 级 Boss 需要已启用 Warrens Boss 的 II→III 升幕");
  if (
    warrensLevelThreeQuests &&
    (readiness.plan.toLevel !== 3 ||
      !d.warrensLevelOneQuests ||
      !d.contentPacks?.includes("warrens") ||
      (d.mode === "stygian" && d.warrensStygianRoomRules !== WARRENS_STYGIAN_ROOM_RULES))
  )
    return rejectBattleCommand(
      state,
      "Warrens III 级任务需要已启用 Warrens 正式任务的 II→III 升幕",
    );
  if (d.explorationSetup?.dungeonLevel !== readiness.plan.fromLevel)
    return rejectBattleCommand(state, "源地牢等级与战役等级不符，未提交升幕");
  if (
    d.hamlet ||
    !d.conditions ||
    !d.trinkets ||
    !d.monsterPool ||
    !d.explorationSetup ||
    !Number.isSafeInteger(state.seed) ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    !Number.isSafeInteger(d.cursor + 100)
  )
    return rejectBattleCommand(state, "升幕须在抽村庄事件前，具有完整牌池与有效RNG游标");
  const issue = buildingLevelsProblem(d) ?? conditionPoolProblem(d.conditions, d.heroes);
  if (issue) return rejectBattleCommand(state, issue);
  const location = d.monsterPool.location;
  const switched =
    (location === "cove" && readiness.location === "cove") ||
    (location === "weald" && wealdLocationActAdvanceEnabled(d)) ||
    (location === "warrens" && warrensCampaignBossesEnabled(d))
      ? switchExpansionActPools(
          location,
          readiness.plan.fromLevel,
          d.monsterPool,
          d.trinkets,
          d.heroes,
          d.contentPacks ?? ["core"],
        )
      : switchRuinsActPools(readiness.plan.fromLevel, d.monsterPool, d.trinkets, d.heroes);
  if (switched.kind === "blocked") return rejectBattleCommand(state, switched.reason);
  const {
    faceTheThreatEmbarkPlan: _embark,
    bossCombatThreatCeased: _ceased,
    nextQuestOffers: _offers,
    ...base
  } = d;
  void _embark;
  void _ceased;
  void _offers;
  const drawn = drawImminentThreatAfterActAdvance(
    {
      ...state,
      dungeon: {
        ...base,
        campaignLevel: readiness.plan.toLevel,
        ...(warrensSwinePrinceII ? { warrensSwinePrinceII } : {}),
        ...(warrensSwinePrinceIII ? { warrensSwinePrinceIII } : {}),
        ...(warrensFleshII ? { warrensFleshII } : {}),
        ...(warrensFleshIII ? { warrensFleshIII } : {}),
        ...(warrensVvulfII ? { warrensVvulfII } : {}),
        ...(warrensVvulfIII ? { warrensVvulfIII } : {}),
      },
    },
    { type: "drawImminentThreatAfterActAdvance" },
  );
  const refusal = drawn.events.find((e) => e.type === "commandRefused");
  if (refusal) return rejectBattleCommand(state, refusal.message);
  const next = drawn.state.dungeon!;
  if (!next.activeBossThreatScriptId || next.unregisteredImminentThreatHold)
    return rejectBattleCommand(state, "新迫近威胁缺少已注册脚本，未提交升幕");
  const deck = [...switched.monsterPool.remaining!];
  const rng = createRng(state.seed);
  for (let i = 0; i < next.cursor; i++) rng.next();
  let cursor = next.cursor;
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    cursor++;
  }
  const wealdTasks =
    wealdLocationActAdvanceEnabled(d) &&
    (readiness.plan.toLevel === 2 || readiness.plan.toLevel === 3)
      ? ({ wealdHigherQuestOffers: "tasks-v1" as const } as const)
      : {};
  return {
    state: {
      ...drawn.state,
      dungeon: {
        ...next,
        ...wealdTasks,
        ...(warrensLevelTwoQuests ? { warrensLevelTwoQuests } : {}),
        ...(warrensLevelThreeQuests ? { warrensLevelThreeQuests } : {}),
        cursor,
        discardedQuests: readiness.plan.retiredQuestIds,
        monsterPool: { ...switched.monsterPool, remaining: deck },
        trinkets: switched.trinkets,
        explorationSetup: { ...d.explorationSetup, dungeonLevel: readiness.plan.toLevel },
      },
    },
    events: [
      ...drawn.events,
      {
        type: "dungeonUpdated",
        message: `战役升至${readiness.plan.toLevel}级：旧任务移出、怪物累加洗牌、地牢饰品换级，等待村庄事件`,
      },
    ],
  };
}
