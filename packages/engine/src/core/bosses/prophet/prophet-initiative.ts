import { ruinsCombatForScript, isRuinsCombatCard } from "../ruins/ruins-combat-levels";
import type { BattleState } from "../../../shared/battle/battle";
import type { GameState } from "../../../shared/core/command";
import { resolveEncounterBossScriptId } from "../encounter-rules";
import { readBossCombatEntry } from "../boss-combat-entry";
import { getBossScript } from "../registry";
import { defaultMonsterTurnActionCount } from "../hooks";

export type InitiativeSide = "hero" | "monster";

/** Prophet 的一张基础先攻补至三张，伴战怪物各自的先攻保留。 */
export function expandProphetIInitiativeDeckSides(
  deck: readonly InitiativeSide[],
  battle: BattleState,
  state: GameState,
): InitiativeSide[] {
  if (!ruinsCombatForScript("prophet", resolveEncounterBossScriptId(state))) return [...deck];
  const script = getBossScript(resolveEncounterBossScriptId(state)!);
  const entry = script ? readBossCombatEntry(script) : undefined;
  if (!entry) return [...deck];
  if (!prophetEntity(battle)) return [...deck];
  const extra = entry.printedInitiativeCards - 1;
  if (extra <= 0) return [...deck];
  return [...deck, ...Array.from({ length: extra }, (): InitiativeSide => "monster")];
}

/** 多行动轮内：完成 3 次先知行动后再记入 `actedIds`（配合先攻 3 张）。 */
export function prophetShouldEnterActedIdsAfterTurn(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  if (!battle?.encounter) return true;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.side !== "monster") return true;
  if (!ruinsCombatForScript("prophet", resolveEncounterBossScriptId(state))) return true;
  if (!isRuinsCombatCard("prophet", actor.monsterCardId)) return true;
  const script = getBossScript(resolveEncounterBossScriptId(state)!);
  if (!script) return true;
  const budget = defaultMonsterTurnActionCount(script, {
    scriptId: script.id,
    monsterEntityId: actorId,
    round: battle.encounter.round,
  });
  if (budget.status !== "ok" || budget.value <= 1) return true;
  return (battle.prophetActionsThisRound ?? 0) >= budget.value;
}

export function bumpProphetIActionRoundCount(state: GameState, actorId: string): GameState {
  const battle = state.battle;
  if (!battle?.encounter) return state;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    actor.dead ||
    !isRuinsCombatCard("prophet", actor.monsterCardId)
  ) {
    return state;
  }
  if (!ruinsCombatForScript("prophet", resolveEncounterBossScriptId(state))) return state;
  const count = battle.prophetActionsThisRound ?? 0;
  return { ...state, battle: { ...battle, prophetActionsThisRound: count + 1 } };
}

export function prophetEntity(battle: BattleState) {
  return battle.entities.find(
    (entity) =>
      entity.side === "monster" &&
      !entity.dead &&
      isRuinsCombatCard("prophet", entity.monsterCardId),
  );
}
