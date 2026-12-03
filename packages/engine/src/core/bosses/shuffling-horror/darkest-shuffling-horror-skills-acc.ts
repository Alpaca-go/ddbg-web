import { rejectBattleCommand } from "../../../shared/battle/battle";
import {
  ECHOING_DISASSEMBLY_SLOT,
  LACERATE_SLOT,
  UNDULATIONS_SLOT,
} from "../../../../../data/src/core/bosses/shuffling-horror/shuffling-horror";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { DARKEST_SHUFFLING_HORROR_SCRIPT_ID } from "../darkest/darkest-mid-boss-scripts";
import {
  allMonsterStanceSlotsFilled,
  SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
} from "./darkest-shuffling-horror-combat-runtime";
import { runDarkestMidBossSkillAcc } from "../darkest/darkest-mid-boss-skill-acc-core";

export const SHUFFLING_HORROR_LACERATE_SKILL_SLOT = LACERATE_SLOT;

const SHUFFLING_HORROR_CTX = {
  scriptId: DARKEST_SHUFFLING_HORROR_SCRIPT_ID,
  monsterCardId: SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
  bossLabel: "Shuffling Horror",
  abilityRef: "boss_ability:p033",
} as const;

export function applyShufflingHorrorLacerate(state: GameState, actorId: string): ApplyResult {
  return runDarkestMidBossSkillAcc(
    state,
    actorId,
    SHUFFLING_HORROR_LACERATE_SKILL_SLOT,
    "Lacerate",
    SHUFFLING_HORROR_CTX,
  );
}

export function playShufflingHorrorUndulations(state: GameState, actorId: string): ApplyResult {
  return runDarkestMidBossSkillAcc(
    state,
    actorId,
    UNDULATIONS_SLOT,
    "Undulations",
    SHUFFLING_HORROR_CTX,
    "rearrangeHeroStances",
  );
}

export function playShufflingHorrorEchoingDisassembly(
  state: GameState,
  actorId: string,
): ApplyResult {
  if (state.battle && allMonsterStanceSlotsFilled(state.battle))
    return rejectBattleCommand(state, "Echoing Disassembly：怪物姿态轨已满，不能使用该技能");
  return runDarkestMidBossSkillAcc(
    state,
    actorId,
    ECHOING_DISASSEMBLY_SLOT,
    "Echoing Disassembly",
    SHUFFLING_HORROR_CTX,
    "summonMissingSupports",
  );
}

export type ApplyShufflingHorrorLacerateCommand = {
  readonly type: "applyShufflingHorrorLacerate";
  readonly actorId: string;
};
