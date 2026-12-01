import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { finishTurn } from "../../shared/dungeon/encounter";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

function purifyContext(state: GameState): string | null {
  const d = state.dungeon;
  if (!d || !covePackSelected(d.contentPacks) || !coveQuestActive(d, "quest:cove:p005"))
    return "非 Purify the Eldritch Signs 任务";
  if (d.rooms.find((r) => r.id === d.position)?.kind !== "objective") return "净化仅在目标房生效";
  return null;
}

function purifyProblem(state: GameState, actorId: string): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  const context = purifyContext(state);
  if (
    context ||
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 1 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.areas.find((a) => a.id === hero.areaId)?.coveRedStar
  )
    return context ?? "净化须站在红星区、至少 1 行动且本场尚未净化";
  if (b.coveEldritchPurifiedThisBattle) return "本场战斗已净化一次 Eldritch Sign";
  if (!b.provisions?.some((p) => p.face === "potion"))
    return "净化须弃置 1 枚 Potion（核心规则书第 12 页瓶形语义）";
  return null;
}

export function readCovePurifySignAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (purifyContext(state) || turn?.type !== "hero") return null;
  return {
    command: { type: "purifyCoveEldritchSign" as const, actorId: turn.actorId },
    disabledReason: purifyProblem(state, turn.actorId),
  };
}

export function purifyCoveEldritchSign(state: GameState, actorId: string): ApplyResult {
  const problem = purifyProblem(state, actorId);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "当前不是英雄回合");
  const pool = b.provisions ?? [];
  const potionIndex = pool.findIndex((p) => p.face === "potion");
  const provisions = pool.filter((_, i) => i !== potionIndex);
  const purified = (state.dungeon!.coveEldritchPurifiedCount ?? 0) + 1;
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Purify the Eldritch Signs：弃 1 Potion 净化；累计 ${purified} 次`,
    },
  ];
  const next: ApplyResult = {
    state: {
      ...state,
      dungeon: { ...state.dungeon!, coveEldritchPurifiedCount: purified },
      battle: {
        ...b,
        coveEldritchPurifiedThisBattle: true,
        provisions,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events,
  };
  return turn.actions === 1 ? finishTurn(next.state, actorId, next.events) : next;
}