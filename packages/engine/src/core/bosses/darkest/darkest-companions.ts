import { MAMMOTH_CYST } from "../../../../../data/src/core/bosses/mammoth-cyst/mammoth-cyst";
import { SHUFFLING_HORROR } from "../../../../../data/src/core/bosses/shuffling-horror/shuffling-horror";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { isAbsoluteNothingnessEntity } from "../ancestor/absolute-nothingness-piece";
import { resolveEncounterBossScriptId } from "../encounter-rules";
import { readFinalFormSequence } from "../final/final-form-sequence";
import {
  DARKEST_SHUFFLING_HORROR_SCRIPT_ID,
  DARKEST_MAMMOTH_CYST_SCRIPT_ID,
} from "./darkest-mid-boss-scripts";

export function isShufflingHorrorMidBossBattle(state: GameState): boolean {
  return resolveEncounterBossScriptId(state) === DARKEST_SHUFFLING_HORROR_SCRIPT_ID;
}

export function isMammothCystMidBossBattle(state: GameState): boolean {
  return resolveEncounterBossScriptId(state) === DARKEST_MAMMOTH_CYST_SCRIPT_ID;
}

/** 只有本次阵亡的主体才触发清场。保留先前阵亡者及伴随怪的原伤口。 */
function clearCompanions(
  result: ApplyResult,
  ids: readonly string[],
  bossCardId: string,
  removeMarkers = false,
) {
  const { state } = result;
  const battle = state.battle!;
  if (
    !battle.entities.some(
      (e) => e.side === "monster" && e.monsterCardId === bossCardId && e.dead && ids.includes(e.id),
    )
  )
    return { result, ids };
  if (removeMarkers) {
    // 第二形态的区域棋子不算击杀，不生成阵亡事件，不参与姿态补位。
    const entities = battle.entities.filter((e) => !isAbsoluteNothingnessEntity(e));
    return { result: { ...result, state: { ...state, battle: { ...battle, entities } } }, ids };
  }
  const companions = battle.entities.filter((e) => e.side === "monster" && !e.dead);
  if (!companions.length) return { result, ids };
  const entities = battle.entities.map((entity) =>
    companions.includes(entity) ? { ...entity, dead: true } : entity,
  );
  return {
    ids: [...ids, ...companions.map((e) => e.id)],
    result: { ...result, state: { ...state, battle: { ...battle, entities } } },
  };
}

export function clearShufflingHorrorCompanions(result: ApplyResult, ids: readonly string[]) {
  const { state } = result;
  return state.legacyDarkestMidBossResolution || !isShufflingHorrorMidBossBattle(state)
    ? { result, ids }
    : clearCompanions(result, ids, SHUFFLING_HORROR.id);
}

export function clearMammothCystCompanions(result: ApplyResult, ids: readonly string[]) {
  const { state } = result;
  return state.legacyDarkestMidBossResolution || !isMammothCystMidBossBattle(state)
    ? { result, ids }
    : clearCompanions(result, ids, MAMMOTH_CYST.id);
}

export function clearFinalFormCompanions(result: ApplyResult, ids: readonly string[]) {
  const sequence = readFinalFormSequence(result.state);
  if (
    !sequence?.current ||
    sequence.progress.status !== "fighting" ||
    sequence.current.id === "heartOfDarkness"
  )
    return { result, ids };
  return clearCompanions(
    result,
    ids,
    sequence.current.actor.cardId,
    sequence.current.id === "ancestor2",
  );
}
