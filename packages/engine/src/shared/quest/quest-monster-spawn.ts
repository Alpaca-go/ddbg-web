import {
  armyMonsterCard,
  firstBattleThreatDeck,
} from "../../core/bosses/necromancer/necromancer-ii-army";
import { biggerTroublesActive, drawBiggerTroublesMonster } from "../../warrens/bosses/encounter";
import { drumsOfDoomLair, drumsOfDoomSpawn } from "../../warrens/quests/p015-drums-of-doom";
import { alphaSwineLair, alphaSwineSpawn } from "../../warrens/quests/p012-alpha-swine";
import { createRng } from "../core/rng";
import { dungeonMonsterPoolCatalogValid } from "../core/monster-pool-validation";
import questCards from "../../../../data/normalized/corebox/quest_cards.json";
import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { MonsterPoolCard } from "../../../../data/src/core/monsters/monster-pool";
import { ruinsMonsterPool } from "../../../../data/src/core/monsters/monster-pool";
import { questCardsSchema } from "../../../../data/src/core/quests/quest-cards";
import type { QuestMonsterPlan } from "../../../../data/src/core/monsters/quest-monster-plan";
import { readQuestMonsterPlan } from "../../../../data/src/core/monsters/quest-monster-plan";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { dungeonMonsterPoolThrough } from "../core/monster-pool-runtime";
import type { SkillStance } from "../../core/heroes/hero-skill";
import { spawnMonsters, type SpawnCard } from "../core/spawn";
import { wealdCroneExceptionOutsidePoolIds } from "../../weald/quests/p002-circle-of-witches-spawn";
import { forcedWealdTaskOutsideIds } from "../../weald/quests/forced-monsters";
import { coveForcedOutsidePoolIds } from "../../cove/quests/forced-monsters";
import { wormSquashOutsidePoolIds } from "../../warrens/quests/p004-worm-squash";
import { ringleadersOutsidePoolIds } from "../../warrens/quests/p006-ringleaders";
import { carrionInfestationOutsidePoolIds } from "../../warrens/quests/p007-carrion-infestation";
import { baitThemOutOutsidePoolIds } from "../../warrens/quests/p008-bait-them-out";

const cards = questCardsSchema.parse(questCards);
const plans = new Map<string, QuestMonsterPlan | undefined>();

export function readQuestMonsterPlanAtRoom(d: DungeonState): QuestMonsterPlan | undefined {
  const room = d.rooms.find((r) => r.id === d.position);
  if (room?.kind !== "objective") return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest) return undefined;
  if (!plans.has(quest.id)) plans.set(quest.id, readQuestMonsterPlan(cards, quest.id));
  const plan = plans.get(quest.id);
  return plan ? { ...plan, source: { ...plan.source } } : undefined;
}

function findQuestMonsterPoolCard(
  catalog: readonly MonsterPoolCard[],
  plan: QuestMonsterPlan,
): MonsterPoolCard | undefined {
  const matches = catalog.filter(
    (entry) =>
      entry.name === plan.monsterName &&
      (plan.printedMonsterLevel === null || entry.level === plan.printedMonsterLevel),
  );
  return matches.length === 1 ? matches[0] : undefined;
}

function questMonsterSpawnCard(
  poolCards: readonly MonsterPoolCard[],
  plan: QuestMonsterPlan,
  dungeonLevel: number,
  remaining: readonly string[] | null,
): SpawnCard | undefined {
  const poolCard = findQuestMonsterPoolCard(poolCards, plan);
  if (!poolCard) return undefined;
  const through = dungeonMonsterPoolThrough({ cards: poolCards }, dungeonLevel);
  let candidates = through.filter((entry) => entry.cardId === poolCard.combatCardId);
  if (!candidates.length && plan.printedMonsterLevel !== null)
    candidates = ruinsMonsterPool(poolCards, plan.printedMonsterLevel).filter(
      (entry) => entry.cardId === poolCard.combatCardId,
    );
  if (!candidates.length) return undefined;
  const order = remaining ?? through.map((entry) => entry.instanceId);
  const picked = order.find((id) => candidates.some((entry) => entry.instanceId === id));
  return candidates.find((entry) => entry.instanceId === picked) ?? candidates[0];
}

/** 任务指定实例 Curio 守卫不在当前 DL 牌堆内时，仅出现在 active，不计入 remaining。 */
export function questMonsterOutsidePoolInstanceIds(d: DungeonState): readonly string[] {
  const active = d.monsterPool?.active;
  if (!active || active.roomId !== d.position) return [];
  const level = d.explorationSetup?.dungeonLevel;
  const pool = d.monsterPool;
  if (!level || !pool || ![1, 2, 3].includes(level) || !dungeonMonsterPoolCatalogValid(d))
    return [];
  const catalog = dungeonMonsterPoolThrough(pool, level);
  const catalogIds = new Set(catalog.map((entry) => entry.instanceId));
  const guard = d.curioRoom?.guardInstanceId;
  const guardOutside =
    guard &&
    d.curioRoom?.roomId === d.position &&
    active.monsters.some((monster) => monster.instanceId === guard) &&
    !catalogIds.has(guard)
      ? [guard]
      : [];
  const packOutside = [
    ...wealdCroneExceptionOutsidePoolIds(d),
    ...forcedWealdTaskOutsideIds(d),
    ...coveForcedOutsidePoolIds(d),
    ...wormSquashOutsidePoolIds(d),
    ...ringleadersOutsidePoolIds(d),
    ...carrionInfestationOutsidePoolIds(d),
    ...baitThemOutOutsidePoolIds(d),
    ...[
      ...(alphaSwineLair(d) ? [alphaSwineSpawn] : []),
      ...(drumsOfDoomLair(d) ? [drumsOfDoomSpawn] : []),
    ]
      .filter(
        (card) =>
          !catalogIds.has(card.instanceId) &&
          active.monsters.some(
            ({ instanceId, cardId }) => instanceId === card.instanceId && cardId === card.cardId,
          ),
      )
      .map(({ instanceId }) => instanceId),
  ];
  const plan = readQuestMonsterPlanAtRoom(d);
  if (!plan || !questMonsterDeploymentMatchesPlan(d, plan))
    return [...guardOutside, ...packOutside];
  const specified =
    plan.printedMonsterLevel === null ? [] : ruinsMonsterPool(pool.cards, plan.printedMonsterLevel);
  const specifiedOutside = active.monsters
    .filter(
      (m) =>
        !catalogIds.has(m.instanceId) &&
        specified.some(
          (c) =>
            c.instanceId === m.instanceId &&
            c.cardId === m.cardId &&
            c.stanceSlots === m.stanceSlots,
        ),
    )
    .map((m) => m.instanceId);
  return [...specifiedOutside, ...guardOutside, ...packOutside];
}

export function questMonsterDeploymentMatchesPlan(
  d: DungeonState,
  plan: QuestMonsterPlan,
): boolean {
  const active = d.monsterPool?.active;
  if (!active || active.roomId !== d.position) return false;
  const poolCard = findQuestMonsterPoolCard(d.monsterPool!.cards, plan);
  if (!poolCard) return false;
  const matches = (spawn: SpawnCard) =>
    spawn.cardId === poolCard.combatCardId &&
    spawn.stanceSlots === poolCard.stanceSlots &&
    spawn.edge === poolCard.edge;
  if (biggerTroublesActive(d))
    return active.monsters[0]?.stanceSlots === 2 && active.monsters.some(matches);
  const captain = plan.questId === "quest:p009" && armyMonsterCard(d);
  if (
    captain &&
    (!d.necromancerIIArmyUsed || (d.phase === "inBattle" && active.monsters.length === 2))
  ) {
    const [first, second] = active.monsters;
    return (
      active.monsters.length === 2 &&
      first?.cardId === captain &&
      first.stance === "aggressive" &&
      first.stanceSlots === 2 &&
      !!second &&
      matches(second)
    );
  }
  return active.monsters.length === 1 && matches(active.monsters[0]!);
}

/** QUEST p9/p13：按计划生成指定怪物；不洗牌、不填满四姿态、不推断额外生成。 */
export function prepareQuestMonsterDeployment(
  state: GameState,
  deployment: Readonly<Record<SkillStance, string>>,
  legacySingle = false,
): ApplyResult | undefined {
  const d = state.dungeon!;
  const plan = readQuestMonsterPlanAtRoom(d);
  if (!plan) return undefined;
  const pool = d.monsterPool!;
  const dungeonLevel = d.explorationSetup!.dungeonLevel;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (!dungeonMonsterPoolCatalogValid(d)) return refuse("怪物目录地点或核准字段无效，未部署");
  if (pool.active || pool.discarded.length)
    return refuse("本场怪物已记录或牌堆状态不一致；不能重抽 / 重洗 / 发奖励");
  const poolCard = findQuestMonsterPoolCard(pool.cards, plan);
  if (!poolCard)
    return refuse(
      `${plan.monsterName} 缺少唯一牌池目录条目，不能伪造任务指定生成（QUEST p${plan.source.page}）`,
    );
  const catalog = dungeonMonsterPoolThrough(pool, dungeonLevel);
  const spawnCard = questMonsterSpawnCard(pool.cards, plan, dungeonLevel, pool.remaining);
  if (!spawnCard)
    return refuse(
      `${plan.monsterName} 缺少真实牌池实例，不能伪造任务指定生成（QUEST p${plan.source.page}）`,
    );
  const baseRemaining = pool.remaining ?? catalog.map((entry) => entry.instanceId);
  const biggerTroubles = biggerTroublesActive(d);
  let cursor = d.cursor;
  const deck = biggerTroubles
    ? baseRemaining.map((id) => catalog.find(({ instanceId }) => instanceId === id)!)
    : [];
  if (deck.some((card) => !card)) return refuse("任务怪物牌堆不守恒");
  if (biggerTroubles && pool.remaining === null) {
    const rng = createRng(state.seed);
    for (let i = 0; i < cursor; i++) rng.next();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
      cursor++;
    }
  }
  const large = biggerTroubles ? drawBiggerTroublesMonster(deck) : undefined;
  if (biggerTroubles && !large) return refuse("Bigger Troubles 的牌堆没有大型怪物");
  // Break Them 首战只从本地牢真实牌堆取队长，其余牌不洗、不抽。指定的 III 级怪仍在池外。
  let captain: SpawnCard | undefined;
  if (
    !legacySingle &&
    plan.questId === "quest:p009" &&
    !d.necromancerIIArmyUsed &&
    armyMonsterCard(d)
  ) {
    if (
      baseRemaining.length !== catalog.length ||
      new Set(baseRemaining).size !== catalog.length ||
      baseRemaining.some((id) => !catalog.some((c) => c.instanceId === id))
    )
      return refuse("Army of the Dead：怪物牌堆不守恒，不能部署");
    const threat = firstBattleThreatDeck(d, catalog);
    if (threat.status === "refused") return refuse(threat.reason);
    captain = threat.deck[0];
    if (!threat.forced || captain?.edge !== "front" || captain.stanceSlots !== 2)
      return refuse("Army of the Dead：缺少已核准的前排 Bone Captain");
  }
  const first = captain ?? large?.first;
  const designated = first?.instanceId === spawnCard.instanceId ? [] : [spawnCard];
  const spawned = spawnMonsters(first ? [first, ...designated] : [spawnCard], deployment, {
    skipUnplaceable: !!large,
  });
  if (spawned.type === "refused") return refuse(spawned.reason);
  const spawnedIds = new Set(spawned.monsters.map(({ instanceId }) => instanceId));
  const discarded = (large?.discarded ?? [])
    .map(({ instanceId }) => instanceId)
    .filter((id) => !spawnedIds.has(id));
  const remaining = (large ? deck.map(({ instanceId }) => instanceId) : baseRemaining).filter(
    (id) => !spawnedIds.has(id) && !discarded.includes(id),
  );
  if (
    remaining.some((id) => spawnedIds.has(id)) ||
    new Set(remaining).size !== remaining.length ||
    remaining.some((id) => !catalog.some((entry) => entry.instanceId === id))
  )
    return refuse("怪物牌堆不守恒，不能推进任务指定生成");
  const missing = poolCard.missingBattleFields.length
    ? `待核实战斗字段：${poolCard.missingBattleFields
        .map(
          (field) =>
            ({ speed: "移动值", stanceGroups: "姿态选招", unverifiedIcons: "未确认图标" })[field],
        )
        .join(" / ")}。`
    : "";
  const bonus =
    plan.lifeBonus || plan.dodgeBonus
      ? `任务加成 Life +${plan.lifeBonus}、Dodge +${plan.dodgeBonus}；`
      : "";
  const level = plan.printedMonsterLevel === null ? "" : ` ${plan.printedMonsterLevel} 级`;
  const blockedReason = captain
    ? "Army of the Dead：首位生成 Bone Captain，占两格。Break Them：随后生成 III 级 Bone Bearer，不抽取其他怪物。"
    : large
      ? `Bigger Troubles：首位部署 ${large.first.cardId}${spawnedIds.has(spawnCard.instanceId) ? `；任务指定怪物 ${spawnCard.cardId} 已入场` : "；任务指定怪物无空位"}`
      : `${bonus}${missing}任务指定已部署${level} ${plan.monsterName}；按已批字段检查后入场。不洗牌、不填满四姿态、不推断额外生成（QUEST p${plan.source.page}）。`;
  const active = d.roomCards!.active!;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor,
        monsterPool: {
          ...pool,
          remaining,
          discarded: [...pool.discarded, ...discarded],
          active: { roomId: d.position, monsters: spawned.monsters, blockedReason },
        },
        roomCards: { ...d.roomCards!, active: { ...active, blockedReason } },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: large
          ? `Bigger Troubles · 首位部署 ${pool.cards.find((c) => c.combatCardId === large.first.cardId)?.name ?? "大型守卫"} · ${plan.monsterName}${spawnedIds.has(spawnCard.instanceId) ? " 已入场" : " 无空位"}`
          : captain
            ? blockedReason
            : `任务指定部署${level} ${plan.monsterName}${plan.lifeBonus ? " · 生命 +" + plan.lifeBonus : ""}${plan.dodgeBonus ? " · 闪避 +" + plan.dodgeBonus : ""}${missing ? " · 部分卡牌仍需核对" : ""}`,
        detail: `QUEST p${plan.source.page} · ${blockedReason}`,
      },
    ],
  };
}

export function readQuestMonsterStatBonuses(
  d: DungeonState,
  spawnCardId: string,
): { lifeBonus: number; dodgeBonus: number } | undefined {
  const plan = readQuestMonsterPlanAtRoom(d);
  if (!plan || !questMonsterDeploymentMatchesPlan(d, plan)) return undefined;
  const poolCard = findQuestMonsterPoolCard(d.monsterPool!.cards, plan);
  if (!poolCard || poolCard.combatCardId !== spawnCardId) return undefined;
  return { lifeBonus: plan.lifeBonus, dodgeBonus: plan.dodgeBonus };
}
