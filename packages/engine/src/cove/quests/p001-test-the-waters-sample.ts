import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { finishTurn } from "../../shared/dungeon/encounter";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./quest-active";
import { testTheWatersQuest } from "../../../../data/src/cove/quests/p001-test-the-waters";

const MAX_SAMPLES = testTheWatersQuest.maxSamples;

function sampleContext(state: GameState): string | null {
  const d = state.dungeon;
  const b = state.battle;
  if (!d || !b || !covePackSelected(d.contentPacks) || !coveQuestActive(d, "quest:cove:p001"))
    return "非 Test the Waters 任务";
  if (d.rooms.find((r) => r.id === d.position)?.kind !== "objective") return "取样仅在目标房生效";
  return null;
}

function sampleProblem(state: GameState, actorId: string): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  const context = sampleContext(state);
  if (
    context ||
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 2 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    hero.side !== "hero" ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.areas.find((a) => a.id === hero.areaId)?.coveSampleAreaA
  )
    return context ?? "取样须站在 Area A、至少 2 行动（Test the Waters）";
  if ((state.dungeon!.coveSampleWoundCount ?? 0) >= MAX_SAMPLES)
    return `任务卡伤口标记已达 ${MAX_SAMPLES} 枚上限`;
  return null;
}

export function readCoveSampleAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (sampleContext(state) || turn?.type !== "hero") return null;
  return {
    command: { type: "gatherCoveWaterSample" as const, actorId: turn.actorId },
    disabledReason: sampleProblem(state, turn.actorId),
  };
}

export function gatherCoveWaterSample(state: GameState, actorId: string): ApplyResult {
  const problem = sampleProblem(state, actorId);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "当前不是英雄回合");
  const wounds = (state.dungeon!.coveSampleWoundCount ?? 0) + 1;
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Test the Waters：花费 2 行动取样；任务卡伤口标记 ${wounds}/${MAX_SAMPLES}`,
    },
  ];
  const next: ApplyResult = {
    state: {
      ...state,
      dungeon: { ...state.dungeon!, coveSampleWoundCount: wounds },
      battle: {
        ...b,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    events,
  };
  return turn.actions <= 2 ? finishTurn(next.state, actorId, next.events) : next;
}
