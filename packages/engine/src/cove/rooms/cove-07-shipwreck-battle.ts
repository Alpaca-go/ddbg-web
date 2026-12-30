import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { finishTurn } from "../../shared/dungeon/encounter-turn-end";
import { nextBattleRoll } from "../../shared/battle/battle-roll";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { PROVISION_FACES, PROVISION_LABELS } from "../../shared/trinkets/loot";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";
import { coveHeroInteractProblem } from "./room-interact";

function storageEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "oldStorage" }> | undefined {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "oldStorage" ? e : undefined;
}

export function coveOldStorageSearch(
  state: GameState,
  actorId: string,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  if (!coveRoomEffectActive(state, "oldStorage"))
    return rejectBattleCommand(state, "当前房间无 Old Storage 效果");
  const effect = storageEffect(state);
  if (!effect) return rejectBattleCommand(state, "缺少 Old Storage 效果");
  const problem = coveHeroInteractProblem(
    state,
    actorId,
    (id) => effect.areaIds.includes(id as "B" | "D" | "I" | "K"),
    1,
  );
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "需要英雄回合");
  if (mode === "validate") return { state, events: [] };
  let base: ApplyResult = {
    state: {
      ...state,
      battle: {
        ...b,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events: [],
  };
  if (effect.searchStress > 0) {
    const passive = triggerBattlePassive(b, state.seed, [actorId], { type: "stress", amount: 1 });
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    base = resolveBattlePressure({
      state: { ...state, battle: passive.battle },
      events: passive.events,
    });
    if (base.events.some((e) => e.type === "commandRefused"))
      return rejectBattleCommand(state, "Old Storage 压力结算失败");
    base = {
      ...base,
      state: {
        ...base.state,
        battle: {
          ...base.state.battle!,
          encounter: {
            ...base.state.battle!.encounter!,
            turn: { ...turn, actions: turn.actions - 1 },
          },
        },
      },
    };
  }
  const roll = nextBattleRoll(base.state.seed, base.state.battle!.rngCursor);
  const level = base.state.dungeon?.explorationSetup?.dungeonLevel ?? 1;
  let next = {
    ...base.state,
    battle: { ...base.state.battle!, rngCursor: base.state.battle!.rngCursor + 1 },
  };
  const events = [
    ...base.events,
    {
      type: "dungeonUpdated" as const,
      message: `Old Storage：搜索掷骰 ${roll}`,
    },
  ];
  if (roll <= 3) {
    const loot = next.battle!.loot;
    if (!loot) return rejectBattleCommand(state, "缺少战利品池");
    next = {
      ...next,
      battle: {
        ...next.battle!,
        loot: { ...loot, gold: loot.gold + 2 * roll },
      },
    };
    events.push({
      type: "roomInteractionResolved",
      actorId,
      message: `Old Storage：1–3）战利品与金币 ×2（+${2 * roll} 金）`,
    });
    return finishSearchTurn(next, actorId, events, turn.actions - 1);
  }
  if (roll <= 8) {
    const choice = {
      id: `cove-old-storage:${next.battle!.choiceCursor}`,
      actorId,
      prompt: "Old Storage：自选一枚补给",
      options: PROVISION_FACES.map((face) => ({ id: face, label: PROVISION_LABELS[face] })),
    };
    return {
      state: {
        ...next,
        battle: {
          ...next.battle!,
          choiceCursor: next.battle!.choiceCursor + 1,
          pending: { type: "coveOldStorageProvision", actorId, choice },
        },
      },
      events,
      pendingChoice: choice,
    };
  }
  const actor = next.battle!.entities.find((e) => e.id === actorId)!;
  const statuses = applyBattleSkillStatuses(
    next.battle!,
    next.battle!.entities,
    "",
    [
      {
        ...fixedDamageResolution(actor, "area:coveOldStorageTrap"),
        targetStatusEffects: [
          {
            kind: "bleed",
            amount: 3,
            duration: level,
          },
        ],
      },
    ],
    next.seed,
    next.battle!.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  next = {
    ...next,
    battle: { ...next.battle!, entities: statuses.entities, rngCursor: statuses.rngCursor },
  };
  events.push(
    {
      type: "passiveTriggered",
      entityId: actorId,
      trigger: "coveOldStorageTrap",
      message: `Trap!：流血 3·${level}t（3/地牢等级）`,
    },
    ...statuses.events,
  );
  return finishSearchTurn(next, actorId, events, turn.actions - 1);
}

function finishSearchTurn(
  state: GameState,
  actorId: string,
  events: readonly import("../../shared/core/command").GameEvent[],
  actionsLeft: number,
): ApplyResult {
  return actionsLeft <= 0 ? finishTurn(state, actorId, events) : { state, events };
}
