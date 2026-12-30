import { drumsOfDoomLair, drumsOfDoomSpawn } from "../../warrens/quests/p015-drums-of-doom";
import { infightingLair, infightingSkiver } from "../../warrens/quests/p014-infighting";
import { alphaSwineLair, alphaSwineSpawn } from "../../warrens/quests/p012-alpha-swine";
import {
  biggerTroublesActive,
  drawBiggerTroublesMonster,
  refillBiggerTroublesSlots,
} from "../../warrens/bosses/encounter";
import { dungeonMonsterPoolCatalogValid } from "../core/monster-pool-validation";
import { dungeonMonsterPoolThrough } from "../core/monster-pool-runtime";
import {
  expeditionRoomCatalogParses,
  ordinaryRoomCardsInCatalog,
  ORDINARY_EXPEDITION_ROOM_COUNT,
  readExpeditionRoomRegion,
} from "./expedition-room-catalog";
import { readExpeditionRoomTile } from "./expedition-room-tile";
import type { ApplyResult, GameState } from "../core/command";
import { createRng, rollD10 } from "../core/rng";
import { spawnMonsters } from "../core/spawn";
import { curioRoomGuardBattleActive, isGuardedDungeonRoom } from "./dungeon-curio-room";
import { prepareCurioRoomGuardMonsters } from "../core/curio-room-guard";
import { allRuinsRoomCardIds } from "./dungeon-objective";
import { readCampaignLevel } from "../hamlet/campaign-level";
import { firstBattleThreatDeck } from "../../core/bosses/necromancer/necromancer-ii-army";
import {
  darkestMidBossDeploymentHold,
  prepareDarkestMidBossDeployment,
} from "../../core/bosses/darkest/darkest-mid-boss-runtime";
import {
  darkestOrdinaryDeploymentHold,
  prepareDarkestOrdinaryMonsterDeployment,
} from "../../core/monsters/darkest-ordinary-monster-deploy";
import { questMonsterDeploymentHold } from "../quest/quest-monster-deployment";
import { prepareQuestMonsterDeployment } from "../quest/quest-monster-spawn";
import { threatIsRealNoL1LairSkipSpawn } from "../../core/quests/p015-threat-is-real-no-l1-lair";
import { prepareWealdQuestExceptionMonsterDeployment } from "../../weald/quests/p002-circle-of-witches-spawn";
import { prepareForcedWealdTaskMonsters } from "../../weald/quests/forced-monsters";
import { prepareCoveForcedMonsterDeployment } from "../../cove/quests/forced-monsters";
import { warrensObjectiveHasLocalMonsters } from "../../warrens/quests/objective-monsters";
import { wormSquashObjective, wormSquashSpawn } from "../../warrens/quests/p004-worm-squash";
import {
  prepareRingleadersDeck,
  ringleadersObjective,
  skipRingleadersLargeMonster,
} from "../../warrens/quests/p006-ringleaders";
import {
  carrionInfestationObjective,
  prepareCarrionInfestationDeck,
} from "../../warrens/quests/p007-carrion-infestation";
import {
  baitThemOutBattleActive,
  prepareBaitThemOutDeck,
} from "../../warrens/quests/p008-bait-them-out";

/** 完整 Common + Ruins（1..DL 累加）一次洗牌，真实抽牌后记录部署，不筛掉缺战斗字段的卡。 */
export function prepareDungeonMonsters(state: GameState, printedCurioGuard = true): ApplyResult {
  return drawDungeonMonsters(state, false, printedCurioGuard);
}

/** 仅供读档比对旧版 Carrion Infestation 的重复实例。原始抽牌由日志重建。 */
export function previousCarrionPool(state: GameState) {
  if (
    !state.dungeon ||
    !carrionInfestationObjective(state.dungeon) ||
    !biggerTroublesActive(state.dungeon)
  )
    return;
  return drawDungeonMonsters(state, true).state.dungeon?.monsterPool;
}

/** 只为完整核验旧版 Break Them 已部署单怪、无法开战的存档。 */
export function previousBreakThemDeployment(state: GameState) {
  if (state.dungeon?.questDistribution?.questId !== "quest:p009") return;
  return drawDungeonMonsters(state, false, true, true).state.dungeon;
}

function drawDungeonMonsters(
  state: GameState,
  legacyCarrionDraw: boolean,
  printedCurioGuard = true,
  legacySingle = false,
): ApplyResult {
  const d = state.dungeon!;
  const pool = d.monsterPool;
  const active = d.roomCards?.active;
  const selected = readExpeditionRoomTile(
    d.roomCards?.cards.find((c) => c.id === active?.cardId),
    d,
    active?.tileId,
  );
  const room = d.rooms.find((r) => r.id === d.position);
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (d.darkest) {
    const darkestDeploy = prepareDarkestMidBossDeployment(state);
    if (darkestDeploy) return darkestDeploy;
    const ordinaryDeploy = prepareDarkestOrdinaryMonsterDeployment(state);
    if (ordinaryDeploy) return ordinaryDeploy;
    const hold = darkestMidBossDeploymentHold(d) ?? darkestOrdinaryDeploymentHold(d);
    if (hold) return refuse(hold);
    return refuse("最暗普通房间怪物部署与 Room Tile 几何仍 hold；目标房须先 prepareDungeonBattle");
  }
  if (
    d.phase !== "awaitingRoom" ||
    d.pending ||
    (room?.cleared && d.baitThemOutRoomId !== d.position) ||
    !isGuardedDungeonRoom(d) ||
    active?.roomId !== d.position ||
    !active?.tileId ||
    selected.status !== "matched" ||
    !expeditionRoomCatalogParses(d.roomCards?.cards, readExpeditionRoomRegion(d))
  )
    return refuse("需要已抽房间与可用板块的获批部署；不能替换房间或提前抽怪物");
  const { deployment } = selected;
  if (curioRoomGuardBattleActive(d, printedCurioGuard)) {
    return prepareCurioRoomGuardMonsters(state, deployment.monsters, printedCurioGuard);
  }
  const wealdException = prepareWealdQuestExceptionMonsterDeployment(state, deployment.monsters);
  const taskForced = prepareForcedWealdTaskMonsters(state, deployment.monsters);
  const coveForced = prepareCoveForcedMonsterDeployment(state, deployment.monsters);
  if (coveForced) return coveForced;
  if (taskForced) return taskForced;
  if (wealdException) return wealdException;
  const questSpawn = prepareQuestMonsterDeployment(state, deployment.monsters, legacySingle);
  if (questSpawn) return questSpawn;
  const questHold = questMonsterDeploymentHold(d);
  if (questHold) return refuse(questHold);
  const roomRegion = readExpeditionRoomRegion(d);
  const roomIds = allRuinsRoomCardIds(d, active.cardId);
  if (
    roomIds.length !== ORDINARY_EXPEDITION_ROOM_COUNT ||
    new Set(roomIds).size !== ORDINARY_EXPEDITION_ROOM_COUNT ||
    roomIds.some(
      (id) => !ordinaryRoomCardsInCatalog(d.roomCards!.cards, roomRegion).some((c) => c.id === id),
    )
  )
    return refuse("房间牌堆不守恒，不能推进怪物部署");
  const dungeonLevel = d.explorationSetup?.dungeonLevel;
  const campaignLevel = readCampaignLevel(d);
  if (
    !dungeonLevel ||
    dungeonLevel !== campaignLevel ||
    ![1, 2, 3].includes(dungeonLevel) ||
    !pool ||
    !dungeonMonsterPoolCatalogValid(d)
  )
    return refuse("本入口需要完整 Common + Ruins 目录，且地牢等级等于战役等级");
  if (pool.active || pool.discarded.length)
    return refuse("本场怪物已记录或牌堆状态不一致；不能重抽 / 重洗 / 发奖励");
  if (!Number.isSafeInteger(d.cursor) || d.cursor < 0) return refuse("RNG 游标无效");
  const catalog = dungeonMonsterPoolThrough(pool, dungeonLevel);
  const ids = pool.remaining ?? catalog.map((card) => card.instanceId);
  if (
    ids.length !== catalog.length ||
    new Set(ids).size !== catalog.length ||
    ids.some((id) => !catalog.some((c) => c.instanceId === id))
  )
    return refuse("怪物牌堆不守恒，不能重新抽牌");
  const deck = ids.map((id) => catalog.find((card) => card.instanceId === id)!);
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  for (let i = pool.remaining === null ? deck.length - 1 : 0; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const threatDeck = firstBattleThreatDeck(d, deck);
  if (threatDeck.status === "refused") return refuse(threatDeck.reason);
  const threatSkip = threatIsRealNoL1LairSkipSpawn(d, room, pool.cards);
  const localLair =
    d.wealdHigherQuestOffers === "tasks-v1" &&
    d.questDistribution?.questId === "quest:weald:p008" &&
    room?.kind === "lair";
  const localWarrensObjective = warrensObjectiveHasLocalMonsters(d);
  const ringleaders = ringleadersObjective(d);
  const carrionInfestation = carrionInfestationObjective(d);
  const biggerTroubles = biggerTroublesActive(d);
  const large = biggerTroubles ? drawBiggerTroublesMonster(threatDeck.deck) : undefined;
  if (biggerTroubles && !large) return refuse("Bigger Troubles 的牌堆没有大型怪物");
  const remainingDeck = large?.tail ?? threatDeck.deck;
  const baitRoll = baitThemOutBattleActive(d) ? rollD10(rng) : undefined;
  const bait =
    baitRoll === undefined
      ? undefined
      : prepareBaitThemOutDeck(large ? remainingDeck : deck, baitRoll);
  if (!large && bait && bait.selected.length !== bait.reinforcementCount + 1)
    return refuse("Bait Them Out 的普通或小型增援怪物不足");
  const skipSpawn = (card: import("../core/spawn").SpawnCard) =>
    card !== large?.first &&
    ((localLair && !card.cardId.includes(":weald:")) ||
      (localWarrensObjective && !card.cardId.includes(":warrens:")) ||
      (ringleaders && skipRingleadersLargeMonster(card)) ||
      Boolean(threatSkip?.(card)));
  const forcedWorm = wormSquashObjective(d);
  const infighting = infightingLair(d);
  const forcedLair = alphaSwineLair(d)
    ? alphaSwineSpawn
    : drumsOfDoomLair(d)
      ? drumsOfDoomSpawn
      : infighting
        ? (infightingSkiver(remainingDeck) ?? infightingSkiver(large?.discarded ?? []))
        : undefined;
  if (infighting && !forcedLair) return refuse("Infighting 的怪物牌堆缺少 Swine Skiver");
  const availableForObjective = !large ? threatDeck.deck : [large.first, ...remainingDeck];
  const deckWithObjective =
    bait?.selected ??
    (carrionInfestation
      ? prepareCarrionInfestationDeck(availableForObjective)
      : ringleaders
        ? prepareRingleadersDeck(availableForObjective)
        : forcedWorm
          ? [wormSquashSpawn, ...remainingDeck]
          : forcedLair
            ? [
                forcedLair,
                ...remainingDeck.filter(({ instanceId }) => instanceId !== forcedLair.instanceId),
              ]
            : remainingDeck);
  if (!deckWithObjective) return refuse("Warrens 目标房缺少任务指定的 Carrion Eater 组件");
  const deploymentDeck = large
    ? [
        large.first,
        ...deckWithObjective.filter(({ instanceId }) => instanceId !== large.first.instanceId),
      ]
    : deckWithObjective;
  const placed = spawnMonsters(deploymentDeck, deployment.monsters, {
    skipSpawn,
    skipUnplaceable:
      !!forcedLair || (!!large && (ringleaders || carrionInfestation || forcedWorm || !!bait)),
  });
  const poolIds = new Set(ids);
  if (placed.type === "refused") return refuse(placed.reason);
  // 累加牌池里的普通食腐虫也可能刚被威胁弃掉。按任务部署时收回已入场的
  // 同一实例；若两只大型怪已占满姿态，未能入场的弃牌仍归弃牌堆。
  const reconcileCarrion = carrionInfestation && large && !legacyCarrionDraw;
  const discardedByThreat = (large?.discarded ?? []).filter(
    ({ instanceId }) =>
      instanceId !== forcedLair?.instanceId &&
      !(reconcileCarrion && placed.monsters.some((monster) => monster.instanceId === instanceId)),
  );
  const deploymentResult = reconcileCarrion
    ? {
        ...placed,
        remaining: placed.remaining.filter(
          (card) => !discardedByThreat.some((discard) => discard.instanceId === card.instanceId),
        ),
      }
    : placed;
  const spawned =
    large && (!bait || bait.reinforcementCount > 0)
      ? refillBiggerTroublesSlots(
          deploymentResult,
          discardedByThreat,
          deployment.monsters,
          rng,
          bait ? (card) => card.stanceSlots === 2 || skipSpawn(card) : skipSpawn,
        )
      : { ...placed, discarded: [...discardedByThreat, ...placed.discarded], extraRolls: 0 };
  if (spawned.type === "refused") return refuse(spawned.reason);
  if (!bait && spawned.monsters.reduce((n, m) => n + m.stanceSlots, 0) !== 4)
    return refuse("牌堆未填满四姿态，不提交半场部署");
  // 被跳过的实体牌也经过抽取，额外插入的任务组件不属于牌池。
  const drawnFromPool = deploymentDeck
    .slice(0, placed.drawn)
    .filter((card) => poolIds.has(card.instanceId)).length;
  const missing = spawned.monsters.flatMap((m) => {
    const card = pool.cards.find((c) => c.combatCardId === m.cardId);
    if (!card) return [];
    const labels = { speed: "移动值", stanceGroups: "姿态选招", unverifiedIcons: "未确认图标" };
    return card.missingBattleFields.length
      ? [`${card.name}：${card.missingBattleFields.map((field) => labels[field]).join(" / ")}`]
      : [];
  });
  const blockedReason = `${missing.length ? `待核实战斗字段：${missing.join("；")}。` : "本场怪物基础字段齐全；入场还需校验完整技能效果。"}部署顺序已记录；进入前校验英雄装备与全部参战卡，不重抽，房间未清理，未发奖励。`;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor:
          d.cursor +
          (pool.remaining === null ? deck.length - 1 : 0) +
          Number(!!bait) +
          spawned.extraRolls,
        monsterPool: {
          ...pool,
          remaining: [...spawned.remaining, ...(bait?.remaining ?? [])]
            .map((m) => m.instanceId)
            .filter((id) => !large || poolIds.has(id)),
          discarded: spawned.discarded.map((m) => m.instanceId),
          active: { roomId: d.position, monsters: spawned.monsters, blockedReason },
        },
        roomCards: { ...d.roomCards!, active: { ...active, blockedReason } },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: large
          ? `Bigger Troubles · 首位部署 ${pool.cards.find((c) => c.combatCardId === large.first.cardId)?.name ?? "大型守卫"}，此前弃置 ${large.discarded.length} 张牌${bait ? ` · 诱敌增援骰 ${baitRoll}` : ""}`
          : bait
            ? `Bait Them Out：增援骰 ${baitRoll}，Swine Skiver 与 ${bait.reinforcementCount} 只增援入场`
            : carrionInfestation
              ? "Carrion Infestation：已部署一只 Large Carrion Eater 和两只 Carrion Eater"
              : `怪物牌堆抽取 ${drawnFromPool} 张，部署 ${spawned.monsters.length} 只守卫${forcedWorm ? "；首位部署任务指定的 II 级 Large Carrion Eater" : ""}${ringleaders ? "；先部署 III 级 Swine Skiver 与 II 级 Large Carrion Eater" : ""}${threatDeck.forced ? "；Army of the Dead 首位生成 Bone Captain" : ""}${missing.length ? " · 部分卡牌仍需核对" : ""}`,
        detail: `怪物池 ${catalog.length} 张（DL${dungeonLevel}） · ${large ? "首位 " + large.first.cardId + " · " : ""}${blockedReason}`,
      },
    ],
  };
}
