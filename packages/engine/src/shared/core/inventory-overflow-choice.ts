import { resumeShriekerAfterOverflow } from "../../weald/bosses/hamlet";
import { runTrinketCommand } from "../trinkets/trinket-reactions";
import type { ApplyResult, Command, GameState } from "./command";
import { rejectBattleCommand } from "../battle/battle";
import { finishTurn } from "../dungeon/encounter";
import { finishQuestProvisionFlow } from "../dungeon/dungeon-starting-provisions";
import { PROVISION_LABELS } from "../trinkets/loot";
import { settleInventoryOverflow } from "./inventory-overflow";

export function chooseInventoryOverflow(state: GameState, command: Command): ApplyResult {
  const hold = state.inventoryOverflowHold!;
  if (
    command.type !== "resolveChoice" ||
    command.choiceId !== hold.choice.id ||
    !hold.choice.options.some((o) => o.id === command.optionId)
  )
    return rejectBattleCommand(state, "请先选择丢弃超出容量的补给");
  const pool =
    hold.location === "battle"
      ? state.battle?.provisions
      : state.dungeon?.explorationSetup?.provisions;
  if (!pool || pool.length <= 16 || !pool.some((p) => p.id === command.optionId))
    return rejectBattleCommand(state, "超额补给选择已失效");
  const provisions = pool.filter((p) => p.id !== command.optionId);
  const { inventoryOverflowHold: _hold, ...base } = state;
  void _hold;
  const next: GameState =
    hold.location === "battle"
      ? { ...base, battle: { ...state.battle!, provisions, pending: hold.battlePending } }
      : {
          ...base,
          dungeon: {
            ...state.dungeon!,
            pending: hold.dungeonPending,
            explorationSetup: { ...state.dungeon!.explorationSetup!, provisions },
          },
        };
  const result: ApplyResult = {
    state: next,
    events: [
      {
        type: "dungeonUpdated",
        message: `补给超额：丢弃 ${PROVISION_LABELS[pool.find((p) => p.id === command.optionId)!.face]}`,
      },
    ],
    ...(hold.pendingChoice ? { pendingChoice: hold.pendingChoice } : {}),
  };
  if (provisions.length > 16) return settleInventoryOverflow(result, hold.resume);
  if (hold.resume.type === "finishTurn") {
    const resumed = finishInventoryOverflowTurn(
      { ...next, inventoryOverflowTurn: hold.resume.actorId },
      command,
    );
    return { ...resumed, events: [...result.events, ...resumed.events] };
  }
  if (hold.resume.type === "shriekerTheft") return resumeShriekerAfterOverflow(result);
  if (hold.resume.type === "questProvisionFlow")
    return finishQuestProvisionFlow(next, [...result.events]);
  return result;
}

/** 最后一行动的拾取，弃置完成才结束回合；保留既有饰品待选重试机制。 */
export function finishInventoryOverflowTurn(state: GameState, command: Command): ApplyResult {
  return runTrinketCommand(state, command, (current) => {
    const { inventoryOverflowTurn: actorId, ...ready } = current;
    if (!actorId) return rejectBattleCommand(current, "补给超额后的回合续接缺失");
    return finishTurn(ready, actorId, []);
  });
}
