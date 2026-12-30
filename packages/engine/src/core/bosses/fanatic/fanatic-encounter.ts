import {
  RUINS_COMBAT_LEVELS,
  ruinsCombatForScript,
  isRuinsCombatCard,
} from "../ruins/ruins-combat-levels";
import { type BattleState } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { SkillTargetSide } from "../../heroes/hero-skill";
import { defaultMonsterTurnActionCount } from "../hooks";
import { readBossCombatEntry } from "../boss-combat-entry";
import { resolveEncounterBossScriptId } from "../encounter-rules";
import { getBossScript } from "../registry";

export function pyreCardId(battle: BattleState) {
  const boss = battle.entities.find((e) => isRuinsCombatCard("fanatic", e.monsterCardId));
  return RUINS_COMBAT_LEVELS.fanatic.find((e) => e.card === boss?.monsterCardId)?.pyre;
}

/** Fanatic 被击败后移出仍在场的 Pyre；保留原伤口与日志身份。 */
export function clearFanaticIPyre(result: ApplyResult, ids: readonly string[]) {
  const battle = result.state.battle!;
  if (
    !ruinsCombatForScript("fanatic", resolveEncounterBossScriptId(result.state)) ||
    !battle.entities.some(
      (e) =>
        e.side === "monster" &&
        isRuinsCombatCard("fanatic", e.monsterCardId) &&
        e.dead &&
        ids.includes(e.id),
    )
  )
    return { result, ids };
  const pyres = battle.entities.filter(
    (e) => e.side === "monster" && e.monsterCardId === pyreCardId(battle) && !e.dead,
  );
  if (!pyres.length) return { result, ids };
  return {
    ids: [...ids, ...pyres.map((e) => e.id)],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...battle,
          entities: battle.entities.map((e) => (pyres.includes(e) ? { ...e, dead: true } : e)),
        },
      },
      events: [
        ...result.events,
        { type: "dungeonUpdated" as const, message: "Fanatic I 被击败：移出火刑架 Pyre" },
      ],
    },
  };
}

export type InitiativeSide = SkillTargetSide;

/** spec §14.5：Fanatic 3 + Pyre 1 共 4 张 monster 先攻（2 实体 + 2 洗入）。 */
export function expandFanaticIInitiativeDeckSides(
  deck: readonly InitiativeSide[],
  battle: BattleState,
  state: GameState,
): InitiativeSide[] {
  if (!ruinsCombatForScript("fanatic", resolveEncounterBossScriptId(state))) return [...deck];
  const script = getBossScript(resolveEncounterBossScriptId(state)!);
  const entry = script ? readBossCombatEntry(script) : undefined;
  if (!entry) return [...deck];
  const living = battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
  const cardIds = new Set(living.map((entity) => entity.monsterCardId));
  if (!cardIds.has(entry.combatMonsterCardId)) {
    return [...deck];
  }
  const hasPyre = cardIds.has(pyreCardId(battle));
  const targetMonsterCards = hasPyre
    ? entry.printedInitiativeCards
    : entry.printedInitiativeCards - 1;
  const monsterSides = deck.filter((side) => side === "monster").length;
  const extra = targetMonsterCards - monsterSides;
  if (extra <= 0) return [...deck];
  return [...deck, ...Array.from({ length: extra }, (): InitiativeSide => "monster")];
}

/** 多行动轮内：Fanatic 完成 3 次行动后再记入 `actedIds`（配合先攻 3 张 Fanatic 语义）。 */
export function fanaticShouldEnterActedIdsAfterTurn(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  if (!battle?.encounter) return true;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.side !== "monster") return true;
  if (!ruinsCombatForScript("fanatic", resolveEncounterBossScriptId(state))) return true;
  if (!isRuinsCombatCard("fanatic", actor.monsterCardId)) return true;
  const script = getBossScript(resolveEncounterBossScriptId(state)!);
  if (!script) return true;
  const budget = defaultMonsterTurnActionCount(script, {
    scriptId: script.id,
    monsterEntityId: actorId,
    round: battle.encounter.round,
  });
  if (budget.status !== "ok" || budget.value <= 1) return true;
  return (battle.fanaticActionsThisRound ?? 0) >= budget.value;
}

export function bumpFanaticIActionRoundCount(state: GameState, actorId: string): GameState {
  const battle = state.battle;
  if (!battle?.encounter) return state;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || !isRuinsCombatCard("fanatic", actor.monsterCardId)) return state;
  if (!ruinsCombatForScript("fanatic", resolveEncounterBossScriptId(state))) return state;
  const count = battle.fanaticActionsThisRound ?? 0;
  return { ...state, battle: { ...battle, fanaticActionsThisRound: count + 1 } };
}
