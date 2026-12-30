import { rejectBattleCommand } from "../../../shared/battle/battle";
import type {
  ApplyResult,
  GameState,
  MonsterSkillResolvedEvent,
} from "../../../shared/core/command";
import { recordMonsterSkill } from "../../../shared/dungeon/encounter-skills";
import { runNecromancerSummon } from "./necromancer-summon";
export { clearNecromancerICompanions } from "./necromancer-summon";

export function continueNecromancerISummon(
  result: ApplyResult,
  resolved: MonsterSkillResolvedEvent,
  casualtyIds: readonly string[],
  displacement?: string,
) {
  return runNecromancerSummon(recordMonsterSkill, result, resolved, casualtyIds, displacement);
}
export function chooseNecromancerISummon(state: GameState, optionId: string): ApplyResult {
  const pending = state.battle?.pending;
  if (pending?.type !== "necromancerSummon") return rejectBattleCommand(state, "没有召唤待选");
  return continueNecromancerISummon(
    { state, events: [] },
    pending.resolved,
    pending.casualtyIds,
    optionId,
  )!;
}
