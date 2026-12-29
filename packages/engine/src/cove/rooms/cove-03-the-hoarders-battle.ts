import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { applyStygianRoomWounds } from "../../shared/core/stygian-room-effects";
import { finishTurn } from "../../shared/dungeon/encounter";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";
import { coveAreaEmptyOfMonsters, coveHeroInteractProblem } from "./room-interact";

function stashEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "stash" }> | undefined {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "stash" ? e : undefined;
}

export function coveStashSearch(
  state: GameState,
  actorId: string,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  if (!coveRoomEffectActive(state, "stash"))
    return rejectBattleCommand(state, "当前房间无 Stash 效果");
  const effect = stashEffect(state);
  if (!effect) return rejectBattleCommand(state, "缺少 Stash 效果数据");
  const problem = coveHeroInteractProblem(state, actorId, (areaId) => areaId === effect.areaId, 2);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  if (b.coveStashUsed) return rejectBattleCommand(state, "本场战斗 Stash 已搜索过");
  if (!coveAreaEmptyOfMonsters(state, effect.areaId))
    return rejectBattleCommand(state, "Stash：区域内不能有存活怪物");
  if (!b.loot || !Number.isSafeInteger(b.loot.gold))
    return rejectBattleCommand(state, "缺少战利品金币池");
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "需要英雄回合");
  if (mode === "validate") return { state, events: [] };
  let result: ApplyResult = {
    state: {
      ...state,
      battle: {
        ...b,
        coveStashUsed: true,
        loot: { ...b.loot, gold: b.loot.gold + 10 },
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    events: [
      {
        type: "roomInteractionResolved",
        actorId,
        message: "Stash：花费 2 行动，战利品 +10 金币（每场一次）",
      },
    ],
  };
  const rate = effect.searchWoundsPerDungeonLevel;
  if (rate > 0) {
    const level = state.dungeon?.explorationSetup?.dungeonLevel ?? 1;
    const wounds = rate * level;
    result = applyStygianRoomWounds(
      result,
      actorId,
      wounds,
      `Stash（Stygian）：搜索承受 ${wounds} 伤口（${rate}/地牢等级）`,
    );
    if (result.events.some((e) => e.type === "commandRefused")) return result;
  }
  if (result.state.battle!.entities.find((e) => e.id === actorId)!.dead) return result;
  return turn.actions - 2 <= 0 ? finishTurn(result.state, actorId, result.events) : result;
}
