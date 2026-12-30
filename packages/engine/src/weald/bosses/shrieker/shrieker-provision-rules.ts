import { readShriekerRuntimeContext } from "./shrieker-shared";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import type { GameState } from "../../../shared/core/command";
import { activeBossThreatMatchesDungeonLocation } from "../../../core/bosses/threat-campaign";

export function shriekerIThreatActive(state: GameState): boolean {
  const d = state.dungeon;
  return (
    !!d &&
    activeBossThreatMatchesDungeonLocation(d) &&
    d.shriekerBossBattles === true &&
    (d.campaignLevel ?? 1) === 1 &&
    d.contentPacks?.includes("weald") === true &&
    d.activeBossThreatScriptId === "boss:weald:shrieker:1" &&
    d.imminentThreatDescriptionCardId === "boss_ability:weald:p001" &&
    d.bossCombatThreatCeased !== "boss:weald:shrieker:1"
  );
}

/** 仅在启用高等级行为的同地点任务读取。战斗面翻开后立即停用。 */
export function shriekerHigherThreatLevel(state: GameState): 2 | 3 | null {
  const d = state.dungeon;
  if (!d || !activeBossThreatMatchesDungeonLocation(d)) return null;
  const c = readShriekerRuntimeContext(state);
  return c && c.level !== 1 && d.bossCombatThreatCeased !== c.scriptId ? c.level : null;
}

/** 仅同地点地牢中的 II 级描述面生效。已掷出的骰子与开局、村庄补给维持原状。 */
export function shriekerSkipsProvisionRolls(d: DungeonState | undefined): boolean {
  return (
    !!d &&
    activeBossThreatMatchesDungeonLocation(d) &&
    d.shriekerProvisionSkipRolls === true &&
    d.wealdHigherBosses === true &&
    d.shriekerBossBattles === true &&
    d.campaignLevel === 2 &&
    d.contentPacks?.includes("weald") === true &&
    !d.darkest &&
    !["awaitingProvisions", "inHamlet"].includes(d.phase) &&
    d.activeBossThreatScriptId === "boss:weald:shrieker:2" &&
    d.imminentThreatDescriptionCardId === "boss_ability:weald:p002" &&
    d.bossCombatThreatCeased !== "boss:weald:shrieker:2"
  );
}
