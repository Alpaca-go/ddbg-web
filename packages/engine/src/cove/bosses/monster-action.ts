import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import {
  applyDrownedCrewAllHandsSummon,
  drownedCrewAllHandsShouldReplaceSkill,
} from "./drowned-crew/drowned-crew-combat-runtime";
import { applyDrownedCrewShantiesOnMonsterSpawn } from "./drowned-crew/drowned-crew-shanties-runtime";
import { chainShamblerTentacleAfterMonsterSkill } from "./shambler/shambler-i-combat-runtime";
import { chainSirenSummonAfterMonsterSkill } from "./siren/siren-combat-runtime";
import {
  applySirenSongOfDesireBeforeFirstAction,
  sirenSongOfDesireShouldApply,
} from "./siren/siren-song-of-desire-runtime";

type CoveMonsterActionPreparation =
  | { readonly kind: "continue"; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly kind: "complete"; readonly result: ApplyResult };

export function prepareCoveMonsterAction(
  state: GameState,
  actorId: string,
): CoveMonsterActionPreparation {
  const song = sirenSongOfDesireShouldApply(state, actorId)
    ? applySirenSongOfDesireBeforeFirstAction(state, actorId)
    : null;
  if (song?.events.some((event) => event.type === "commandRefused"))
    return { kind: "complete", result: song };

  const preparedState = song?.state.battle ? song.state : state;
  const events = song?.events ?? [];
  if (drownedCrewAllHandsShouldReplaceSkill(preparedState, actorId)) {
    const summoned = applyDrownedCrewAllHandsSummon(preparedState, actorId);
    return {
      kind: "complete",
      result: events.length ? { ...summoned, events: [...events, ...summoned.events] } : summoned,
    };
  }
  return { kind: "continue", state: preparedState, events };
}

export function resolveCoveMonsterSkillTriggers(
  before: GameState,
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
  targetMode: "single" | "multiple",
): ApplyResult {
  // 正式遭遇由回合收尾处理 Shambler。单目标沙盒攻击保留独立的触手触发。
  const afterShambler =
    targetMode === "single" && !result.state.battle?.encounter
      ? chainShamblerTentacleAfterMonsterSkill(result, actorId, skillSlot)
      : result;
  const afterSiren = chainSirenSummonAfterMonsterSkill(afterShambler, actorId, skillSlot);
  return applyDrownedCrewShantiesOnMonsterSpawn(before, afterSiren);
}
