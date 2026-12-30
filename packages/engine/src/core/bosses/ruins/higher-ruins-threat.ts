import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { readActiveBossThreatScript, readDungeonBossThreatScript } from "../threat-script";
import { runBossHook } from "../hooks";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";

export function higherRuinsThreat(d: DungeonState | undefined, side: "dungeon" | "hamlet") {
  const script =
    d && (side === "dungeon" ? readDungeonBossThreatScript(d) : readActiveBossThreatScript(d));
  if (!script) return undefined;
  const effect =
    side === "dungeon"
      ? runBossHook(script, "threatPassiveDungeon", { scriptId: script.id, side })
      : runBossHook(script, "threatPassiveHamlet", { scriptId: script.id, side });
  return effect.status === "ok" && effect.effect === "ruinsHigherThreat" ? effect : undefined;
}

export function higherRuinsScoutingStress(d: DungeonState): number {
  return higherRuinsThreat(d, "dungeon")?.kind === "scoutStress" ? 1 : 0;
}

/** 首次金币/饰品行前掷一次；停点与 JSON 续接保留结果，不重复掷骰。 */
export function curioRewardTheft(d: DungeonState, seed: number): DungeonState {
  const active = d.curio?.active;
  if (
    !active ||
    active.collectorTheftRoll !== undefined ||
    higherRuinsThreat(d, "dungeon")?.kind !== "curioTheft"
  )
    return d;
  const roll = nextBattleRoll(seed, d.cursor);
  return {
    ...d,
    cursor: d.cursor + 1,
    curio: { ...d.curio!, active: { ...active, collectorTheftRoll: roll } },
  };
}
