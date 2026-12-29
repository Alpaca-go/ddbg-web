import type { ApplyResult, GameState } from "../../shared/core/command";
import { settleInventoryOverflow } from "../../shared/core/inventory-overflow";
import { finishTurn } from "../../shared/dungeon/encounter";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { PROVISION_FACES, PROVISION_LABELS, type ProvisionFace } from "../../shared/trinkets/loot";

export function resolveRoomProvision(
  state: GameState,
  optionId: string,
  kind: "coveHideoutProvision" | "coveOldStorageProvision",
): ApplyResult {
  const b = state.battle!;
  const pending = b.pending;
  const turn = b.encounter?.turn;
  const hideout = kind === "coveHideoutProvision";
  const name = hideout ? "Hideout" : "Old Storage";
  if (pending?.type !== kind || turn?.type !== "hero" || turn.actorId !== pending.actorId)
    return rejectBattleCommand(state, name + " 选择已失效");
  const face = optionId as ProvisionFace;
  if (!PROVISION_FACES.includes(face)) return rejectBattleCommand(state, "补给面无效");
  if (!b.provisions || (!state.inventoryOverflow && b.provisions.length >= 16))
    return rejectBattleCommand(state, "补给池已满或缺失");
  const prefix = hideout ? "cove-hideout:" : "cove-storage:";
  let cursor = b.loot?.provisionCursor ?? b.provisions.length;
  // 旧日志沿用原来的实例编号。新战役中连续搜索不能产生重复的补给 ID。
  if (state.inventoryOverflow) while (b.provisions.some((p) => p.id === prefix + cursor)) cursor++;
  const result: ApplyResult = {
    state: {
      ...state,
      battle: { ...b, pending: null, provisions: [...b.provisions, { id: prefix + cursor, face }] },
    },
    events: [
      {
        type: "roomInteractionResolved",
        actorId: turn.actorId,
        message: name + "：获得 " + PROVISION_LABELS[face],
      },
    ],
  };
  if (turn.actions > 0) return result;
  const checked = settleInventoryOverflow(result, { type: "finishTurn", actorId: turn.actorId });
  return checked.pendingChoice || checked.events.some((e) => e.type === "commandRefused")
    ? checked
    : finishTurn(result.state, turn.actorId, result.events);
}
