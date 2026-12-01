import { readBasicQuest } from "../../../../data/src/core/quests/basic-quests";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { SkillStance } from "../../core/heroes/hero-skill";
import { spawnMonsters, type SpawnCard } from "../../shared/core/spawn";
import { createRng } from "../../shared/core/rng";
import { dungeonMonsterPoolThrough } from "../../shared/core/monster-pool-runtime";
import { dungeonMonsterPoolCatalogValid } from "../../shared/core/monster-pool-validation";
import { covePackSelected } from "../mechanics";

const UCA_MAJOR_LARGE: SpawnCard = {
  instanceId: "quest-exception:cove:uca-major:0",
  cardId: "monster_large:cove:p001",
  edge: "front",
  stanceSlots: 2,
  verified: true,
};

const SQUIFFY: SpawnCard = {
  instanceId: "quest-exception:cove:squiffy:0",
  cardId: "monster_medium:cove:p020",
  edge: "back",
  stanceSlots: 1,
  verified: true,
};

export function coveForcedSpawnPlan(d: DungeonState): SpawnCard[] {
  if (
    !covePackSelected(d.contentPacks) ||
    d.rooms.find((r) => r.id === d.position)?.kind !== "objective"
  )
    return [];
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("coveObjectiveForcedSpawn" in quest)) return [];
  switch (quest.coveObjectiveForcedSpawn) {
    case "deepHorrorsI":
      return [UCA_MAJOR_LARGE];
    case "deepHorrorsII":
      return [UCA_MAJOR_LARGE, SQUIFFY];
    case "deepOnes2Squiffy":
      return [SQUIFFY];
    default:
      return [];
  }
}

export function coveObjectiveCoveMonstersOnly(d: DungeonState): boolean {
  if (!covePackSelected(d.contentPacks)) return false;
  const quest = readBasicQuest(d.questDistribution);
  return !!quest && "coveObjectiveCoveMonstersOnly" in quest;
}

export function coveForcedOutsidePoolIds(d: DungeonState): readonly string[] {
  const forced = coveForcedSpawnPlan(d);
  const active = d.monsterPool?.active;
  if (!active || active.roomId !== d.position) return [];
  return forced
    .filter((card) =>
      active.monsters.some(
        (m) =>
          m.instanceId === card.instanceId &&
          m.cardId === card.cardId &&
          m.stanceSlots === card.stanceSlots,
      ),
    )
    .map((c) => c.instanceId);
}

/** p003 / p008 / p013：先从牌堆抽出指定怪，再按条目补满或只抽一只。 */
export function prepareCoveForcedMonsterDeployment(
  state: GameState,
  deployment: Readonly<Record<SkillStance, string>>,
): ApplyResult | undefined {
  const d = state.dungeon!;
  const forced = coveForcedSpawnPlan(d);
  if (!forced.length) return undefined;
  const quest = readBasicQuest(d.questDistribution)!;
  const pool = d.monsterPool!;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (
    !dungeonMonsterPoolCatalogValid(d) ||
    pool.location !== "cove" ||
    pool.active ||
    pool.discarded.length ||
    !Number.isSafeInteger(d.cursor)
  )
    return refuse("Cove 任务指定怪物来源或牌池状态不符");
  const catalog = dungeonMonsterPoolThrough(pool, d.explorationSetup!.dungeonLevel);
  const localOnly = coveObjectiveCoveMonstersOnly(d);
  const ids = pool.remaining ?? catalog.map((c) => c.instanceId);
  const drawable = localOnly
    ? catalog.filter((c) => c.cardId.includes(":cove:")).map((c) => c.instanceId)
    : ids;
  const deck = drawable.map((id) => catalog.find((c) => c.instanceId === id)!);
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const spawnKind =
    "coveObjectiveForcedSpawn" in quest ? quest.coveObjectiveForcedSpawn : undefined;
  const deepHorrorsII = spawnKind === "deepHorrorsII";
  const deepHorrorsI = spawnKind === "deepHorrorsI";
  const extraDraws = deepHorrorsII ? 1 : deepHorrorsI ? Math.max(0, 4 - forced.length) : 0;
  const shuffleDeck = [...deck];
  if (pool.remaining === null && extraDraws > 0)
    for (let i = shuffleDeck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [shuffleDeck[i], shuffleDeck[j]] = [shuffleDeck[j]!, shuffleDeck[i]!];
    }
  const extras = shuffleDeck.slice(0, extraDraws).map((entry) => ({
    instanceId: entry.instanceId,
    cardId: entry.cardId,
    edge: entry.edge,
    stanceSlots: entry.stanceSlots,
    verified: true as const,
  }));
  const onlyLocalFill = localOnly && !deepHorrorsII && !deepHorrorsI;
  let spawnList = [...forced, ...extras];
  if (onlyLocalFill) {
    while (spawnList.length < 4 && shuffleDeck.length > spawnList.length - forced.length) {
      const next = shuffleDeck[spawnList.length - forced.length];
      if (!next) break;
      spawnList.push({
        instanceId: next.instanceId,
        cardId: next.cardId,
        edge: next.edge,
        stanceSlots: next.stanceSlots,
        verified: true,
      });
    }
  }
  let spawned = spawnMonsters(spawnList, deployment);
  if (spawned.type === "refused") return refuse(spawned.reason);
  const forcedIds = new Set(forced.map((c) => c.instanceId));
  const remaining = ids.filter(
    (id) =>
      !spawned.monsters.some((m) => m.instanceId === id) &&
      !spawned.discarded.some((c) => c.instanceId === id),
  );
  const discarded = spawned.discarded
    .filter((c) => !forcedIds.has(c.instanceId))
    .map((c) => c.instanceId);
  const blockedReason = `Cove 任务 ${quest.id} 指定抽出后部署；战后牌堆复用`;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor: d.cursor + extraDraws,
        monsterPool: {
          ...pool,
          remaining,
          discarded: [...pool.discarded, ...discarded],
          active: { roomId: d.position, monsters: spawned.monsters, blockedReason },
        },
        roomCards: { ...d.roomCards!, active: { ...d.roomCards!.active!, blockedReason } },
      },
    },
    events: [{ type: "dungeonUpdated", message: blockedReason }],
  };
}