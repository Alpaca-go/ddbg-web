import type { BattleEntity, BattleState } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { readCoveDeployedCombatEntry } from "./boss-deploy";
import { applyDrownedCrewBattleStart } from "./drowned-crew/drowned-crew-combat-runtime";
import { applyDrownedCrewShantiesOnBattleStart } from "./drowned-crew/drowned-crew-shanties-runtime";
import { applyShamblerBattleStart } from "./shambler/shambler-i-combat-runtime";

export { chainShamblerTentacleAfterMonsterSkill as resolveCoveEncounterMonsterSkill } from "./shambler/shambler-i-combat-runtime";
export { bumpSirenActionRoundCount } from "./siren/siren-song-of-desire-runtime";

export function applyCoveBossBattleStart(state: GameState): ApplyResult {
  const shambler = applyShamblerBattleStart(state);
  if (shambler.events.some((event) => event.type === "commandRefused")) return shambler;
  const crew = applyDrownedCrewBattleStart(shambler.state);
  return {
    state: crew.state,
    events: [...shambler.events, ...crew.events],
  };
}

export function expandCoveBossInitiativeDeckSides(
  deck: BattleEntity["side"][],
  battle: BattleState,
  state: GameState,
): BattleEntity["side"][] {
  const boss =
    readCoveDeployedCombatEntry(state, "siren") ??
    readCoveDeployedCombatEntry(state, "drowned-crew");
  if (
    !boss ||
    !battle.entities.some(
      (entity) => !entity.dead && entity.monsterCardId === boss.combatMonsterCardId,
    )
  )
    return deck;

  const expanded = [...deck];
  for (let count = 1; count < boss.printedInitiativeCards; count++) expanded.push("monster");
  return expanded;
}

export function clearCoveBossRoundActions(battle: BattleState): BattleState {
  const { sirenActionsThisRound, drownedCrewActionsThisRound, ...rest } = battle;
  void sirenActionsThisRound;
  void drownedCrewActionsThisRound;
  return rest;
}

export function recordCoveDrownedCrewTurn(state: GameState, actor: BattleEntity): GameState {
  const crew = readCoveDeployedCombatEntry(state, "drowned-crew");
  const battle = state.battle;
  if (!battle || !crew || actor.dead || actor.monsterCardId !== crew.combatMonsterCardId)
    return state;
  return {
    ...state,
    battle: {
      ...battle,
      drownedCrewActionsThisRound: (battle.drownedCrewActionsThisRound ?? 0) + 1,
    },
  };
}

export function coveBossActionQuotaReached(state: GameState, actor: BattleEntity): boolean {
  const crew = readCoveDeployedCombatEntry(state, "drowned-crew");
  const siren = readCoveDeployedCombatEntry(state, "siren");
  const battle = state.battle;
  return (
    (!crew ||
      actor.monsterCardId !== crew.combatMonsterCardId ||
      (battle?.drownedCrewActionsThisRound ?? 0) >= crew.printedActionsPerRound) &&
    (!siren ||
      actor.monsterCardId !== siren.combatMonsterCardId ||
      (battle?.sirenActionsThisRound ?? 0) >= siren.printedActionsPerRound)
  );
}

export function applyCoveBossBattleStartAfterLoot(
  state: GameState,
  battle: BattleState,
  shanties: BattleState["coveShanties"],
): ApplyResult {
  return shanties
    ? applyDrownedCrewShantiesOnBattleStart({
        ...state,
        battle: { ...battle, coveShanties: shanties },
      })
    : { state: { ...state, battle }, events: [] };
}

export function readCoveSelfShuffleExemptionCardId(state: GameState): string | undefined {
  return readCoveDeployedCombatEntry(state, "shambler")?.combatMonsterCardId;
}
