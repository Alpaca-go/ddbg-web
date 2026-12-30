import type { ApplyResult, GameState, PendingChoice } from "./command";
import type { BattleState } from "../battle/battle";
import { rejectBattleCommand } from "../battle/battle";
import { isQuestProvisionId } from "../quest/quest-provisions";
import { PROVISION_FACES, PROVISION_LABELS } from "../trinkets/loot";

export type InventoryOverflowResume =
  | { readonly type: "shriekerTheft" }
  | { readonly type: "result" }
  | { readonly type: "finishTurn"; readonly actorId: string }
  | { readonly type: "questProvisionFlow" };
export type InventoryOverflowHold = {
  readonly location: "battle" | "dungeon";
  readonly choice: PendingChoice;
  readonly resume: InventoryOverflowResume;
  readonly battlePending: BattleState["pending"];
  readonly dungeonPending: PendingChoice | null;
  readonly pendingChoice?: PendingChoice;
};
export function withInventoryOverflow(state: GameState): GameState {
  // 同一条命令会在执行前和结算时经过这里。饰品重选的原始状态也必须已启用。
  const original = state.trinketChoice?.original;
  if (
    state.inventoryOverflow === true &&
    (!state.dungeon || state.dungeon.inventoryOverflow === true) &&
    (!original ||
      (original.inventoryOverflow === true &&
        (!original.dungeon || original.dungeon.inventoryOverflow === true)))
  )
    return state;
  return {
    ...state,
    inventoryOverflow: true,
    ...(state.trinketChoice
      ? {
          trinketChoice: {
            ...state.trinketChoice,
            original: {
              ...state.trinketChoice.original,
              inventoryOverflow: true,
              ...(state.trinketChoice.original.dungeon
                ? { dungeon: { ...state.trinketChoice.original.dungeon, inventoryOverflow: true } }
                : {}),
            },
          },
        }
      : {}),
    ...(state.dungeon ? { dungeon: { ...state.dungeon, inventoryOverflow: true } } : {}),
  };
}

/** 全部取得后，从新旧补给共同选择弃置；任务道具仍遵循不可弃置限制。 */
export function settleInventoryOverflow(
  result: ApplyResult,
  resume: InventoryOverflowResume = { type: "result" },
): ApplyResult {
  const state = result.state;
  if (
    !state.inventoryOverflow ||
    state.inventoryOverflowHold ||
    result.events.some((e) => e.type === "commandRefused")
  )
    return result;
  // Wild 先选齐骰面，再比较全部所得，不重复掷骰。
  if (
    result.pendingChoice?.options.length &&
    result.pendingChoice.options.every((o) =>
      PROVISION_FACES.includes(o.id as (typeof PROVISION_FACES)[number]),
    )
  )
    return result;
  const location = state.battle ? "battle" : "dungeon";
  const pool =
    location === "battle" ? state.battle?.provisions : state.dungeon?.explorationSetup?.provisions;
  if (!pool || pool.length <= 16) return result;
  if (new Set(pool.map((p) => p.id)).size !== pool.length)
    return rejectBattleCommand(state, "超额补给实例重复，不能丢弃");
  const decision = state.inventoryOverflowDecision ?? 0;
  const choice: PendingChoice = {
    id: `inventory-overflow:${decision}`,
    prompt: `已取得全部补给：${pool.length}/16，选择丢弃 ${pool.length - 16} 颗超额补给`,
    options: pool
      .filter((p) => !isQuestProvisionId(p.id))
      .map((p, i) => ({
        id: p.id,
        label: `丢弃${PROVISION_LABELS[p.face]}（${i + 1}）`,
      })),
  };
  if (!choice.options.length) return rejectBattleCommand(state, "没有可丢弃的普通补给");
  return {
    state: {
      ...state,
      inventoryOverflowDecision: decision + 1,
      inventoryOverflowHold: {
        location,
        choice,
        resume,
        battlePending: state.battle?.pending ?? null,
        dungeonPending: state.dungeon?.pending ?? null,
        ...(result.pendingChoice ? { pendingChoice: result.pendingChoice } : {}),
      },
      ...(location === "battle"
        ? { battle: { ...state.battle!, pending: { type: "inventoryOverflow", choice } } }
        : { dungeon: { ...state.dungeon!, pending: choice } }),
    },
    events: result.events,
    pendingChoice: choice,
  };
}
