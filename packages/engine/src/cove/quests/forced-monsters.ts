import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { DungeonBattleCatalog } from "../../shared/dungeon/dungeon";
import type { SkillStance } from "../../core/heroes/hero-skill";
import { spawnMonsters, type SpawnCard, type SpawnPlacement } from "../../shared/core/spawn";
import { createRng } from "../../shared/core/rng";
import { dungeonMonsterPoolThrough } from "../../shared/core/monster-pool-runtime";
import { dungeonMonsterPoolCatalogValid } from "../../shared/core/monster-pool-validation";
import { covePackSelected } from "../mechanics";
import { buildCoveHigherEmbarkMonsterCatalog } from "../monsters/embark-monster-catalog";

export function prepareCoveForcedBattleCatalog(
  dungeon: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalog: DungeonBattleCatalog["monsters"],
) {
  const ids = coveForcedOutsidePoolIds(dungeon);
  const forcedSpawns = spawns.filter((spawn) => ids.includes(spawn.instanceId));
  const forcedCards = forcedSpawns.length
    ? [...buildCoveHigherEmbarkMonsterCatalog(2), ...buildCoveHigherEmbarkMonsterCatalog(3)].filter(
        (card) => forcedSpawns.some((spawn) => spawn.cardId === card.id),
      )
    : [];
  return {
    cards: [
      ...catalog.map((card) => forcedCards.find((forced) => forced.id === card.id) ?? card),
      ...forcedCards.filter((forced) => !catalog.some((card) => card.id === forced.id)),
    ],
    allows: (spawn: SpawnPlacement, card: DungeonBattleCatalog["monsters"][number]) =>
      covePackSelected(dungeon.contentPacks) &&
      dungeon.monsterPool?.location === "cove" &&
      ids.includes(spawn.instanceId) &&
      forcedCards.some((forced) => forced === card),
  };
}

export function isCoveLocalBattleMonster(
  dungeon: DungeonState,
  spawn: SpawnPlacement,
  cardId: string,
) {
  return (
    covePackSelected(dungeon.contentPacks) &&
    dungeon.monsterPool?.location === "cove" &&
    dungeon.monsterPool.coveInstances?.some(
      (entry) =>
        entry.combatReady &&
        entry.instanceId === spawn.instanceId &&
        entry.cardId === cardId &&
        entry.stanceSlots === spawn.stanceSlots,
    )
  );
}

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
          m.edge === card.edge &&
          m.stanceSlots === card.stanceSlots,
      ),
    )
    .map((c) => c.instanceId);
}

/** p003 / p008 / p009 / p013：强制抽出 + 按 R16–17 四格容量补满，或仅 Cove 牌堆填满。 */
export function prepareCoveForcedMonsterDeployment(
  state: GameState,
  deployment: Readonly<Record<SkillStance, string>>,
): ApplyResult | undefined {
  const d = state.dungeon!;
  const forced = coveForcedSpawnPlan(d);
  const localOnly =
    coveObjectiveCoveMonstersOnly(d) &&
    d.rooms.find((r) => r.id === d.position)?.kind === "objective";
  if (!forced.length && !localOnly) return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest) return undefined;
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
  const ids = pool.remaining ?? catalog.map((c) => c.instanceId);
  const drawable = localOnly
    ? catalog.filter((c) => c.cardId.includes(":cove:")).map((c) => c.instanceId)
    : ids;
  const deck = drawable.map((id) => catalog.find((c) => c.instanceId === id)!);
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const shuffleDeck = [...deck];
  const needsShuffle =
    pool.remaining === null && shuffleDeck.length > 0 && (forced.length > 0 || localOnly);
  if (needsShuffle) {
    for (let i = shuffleDeck.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [shuffleDeck[i], shuffleDeck[j]] = [shuffleDeck[j]!, shuffleDeck[i]!];
    }
  }
  const spawnKind =
    "coveObjectiveForcedSpawn" in quest ? quest.coveObjectiveForcedSpawn : undefined;
  const tail =
    spawnKind === "deepHorrorsII"
      ? shuffleDeck.slice(0, 1)
      : forced.length || localOnly
        ? shuffleDeck
        : [];
  // Q-194 / R17：p008 的补抽大型怪也可替换最后生成的非大型怪。
  const spawned = spawnMonsters([...forced, ...tail], deployment);
  if (spawned.type === "refused") return refuse(spawned.reason);
  if (spawned.monsters.reduce((n, m) => n + m.stanceSlots, 0) !== 4)
    return refuse("Cove 任务部署未填满四姿态格");
  const forcedIds = new Set(forced.map((c) => c.instanceId));
  const poolDraws = Math.max(0, spawned.drawn - forced.length);
  const shuffleCursor = needsShuffle ? shuffleDeck.length - 1 : 0;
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
        cursor: d.cursor + shuffleCursor + poolDraws,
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
