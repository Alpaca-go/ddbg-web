import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import {
  PROVISION_FACES,
  PROVISION_LABELS,
  type ProvisionFace,
} from "../../shared/trinkets/loot";
import { finishTurn } from "../../shared/dungeon/encounter";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";
import { coveHeroInteractProblem } from "./cove-room-interact";

export function coveHideout(state: GameState, actorId: string): ApplyResult {
  if (!coveRoomEffectActive(state, "lairsInTunnels"))
    return rejectBattleCommand(state, "当前房间无 Hideout 效果");
  const effect = readActiveCoveRoomEffect(state.dungeon);
  if (effect?.kind !== "lairsInTunnels")
    return rejectBattleCommand(state, "缺少 Hideout 区域数据");
  const problem = coveHeroInteractProblem(
    state,
    actorId,
    (id) => id === effect.hideoutAreaId,
    1,
  );
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "需要英雄回合");
  if (!b.provisions || b.provisions.length >= 16)
    return rejectBattleCommand(state, "Hideout：补给池已满或缺失");
  const choice = {
    id: `cove-hideout:${b.choiceCursor}`,
    actorId,
    prompt: "Hideout：自选一枚补给",
    options: PROVISION_FACES.map((face) => ({ id: face, label: PROVISION_LABELS[face] })),
  };
  return {
    state: {
      ...state,
      battle: {
        ...b,
        choiceCursor: b.choiceCursor + 1,
        pending: { type: "coveHideoutProvision", actorId, choice },
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events: [
      {
        type: "roomInteractionResolved",
        actorId,
        message: "Hideout：花费 1 行动，选择补给",
      },
    ],
    pendingChoice: choice,
  };
}

export function resolveCoveHideoutProvision(state: GameState, optionId: string): ApplyResult {
  const b = state.battle!;
  const pending = b.pending;
  if (pending?.type !== "coveHideoutProvision")
    return rejectBattleCommand(state, "Hideout 选择已失效");
  if (!PROVISION_FACES.includes(optionId as ProvisionFace))
    return rejectBattleCommand(state, "补给面无效");
  const turn = b.encounter!.turn;
  if (turn.type !== "hero" || turn.actorId !== pending.actorId)
    return rejectBattleCommand(state, "Hideout 的英雄回合已失效");
  const face = optionId as ProvisionFace;
  const next = {
    ...state,
    battle: {
      ...b,
      pending: null,
      provisions: [
        ...b.provisions!,
        { id: `cove-hideout:${b.loot?.provisionCursor ?? b.provisions!.length}`, face },
      ],
    },
  };
  const events = [
    {
      type: "roomInteractionResolved" as const,
      actorId: pending.actorId,
      message: `Hideout：获得 ${PROVISION_LABELS[face]}`,
    },
  ];
  return turn.actions <= 0
    ? finishTurn(next, pending.actorId, events)
    : { state: next, events };
}