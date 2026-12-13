import { readDungeonBossThreatScript } from "../../../core/bosses/threat-passive-runtime";
import { spawnMonsters, type SpawnCard } from "../../../shared/core/spawn";
import type { Rng } from "../../../shared/core/rng";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { FLESH_II_SCRIPT_ID, FLESH_III_SCRIPT_ID } from "./flesh-higher";

export function biggerTroublesActive(dungeon: DungeonState): boolean {
  const scriptId = readDungeonBossThreatScript(dungeon)?.id;
  return scriptId === FLESH_II_SCRIPT_ID || scriptId === FLESH_III_SCRIPT_ID;
}

/** Warrens 规则书第 4 页：从当前牌堆顶逐张弃到第一张大型怪物。 */
export function drawBiggerTroublesMonster(deck: readonly SpawnCard[]) {
  const index = deck.findIndex(({ stanceSlots }) => stanceSlots === 2);
  if (index < 0) return undefined;
  return { first: deck[index]!, discarded: deck.slice(0, index), tail: deck.slice(index + 1) };
}

export function refillBiggerTroublesSlots(
  spawned: Extract<ReturnType<typeof spawnMonsters>, { type: "spawned" }>,
  discarded: readonly SpawnCard[],
  starts: Parameters<typeof spawnMonsters>[1],
  rng: Rng,
  skipSpawn?: (card: SpawnCard) => boolean,
) {
  if (
    spawned.monsters.reduce((slots, monster) => slots + monster.stanceSlots, 0) === 4 ||
    !discarded.length
  )
    return { ...spawned, discarded: [...discarded, ...spawned.discarded], extraRolls: 0 };

  const recycled = [...discarded];
  for (let i = recycled.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [recycled[i], recycled[j]] = [recycled[j]!, recycled[i]!];
  }
  const refill = spawnMonsters(recycled, starts, {
    initial: spawned.monsters,
    skipUnplaceable: true,
    ...(skipSpawn ? { skipSpawn } : {}),
  });
  if (refill.type === "refused") return refill;
  return {
    ...refill,
    remaining: [...spawned.remaining, ...refill.remaining],
    discarded: [...spawned.discarded, ...refill.discarded],
    extraRolls: recycled.length - 1,
  };
}
