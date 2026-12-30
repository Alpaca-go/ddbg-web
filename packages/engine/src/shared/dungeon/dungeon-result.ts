import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";

export const rejectDungeonCommand = (state: GameState, message: string): ApplyResult => ({
  state,
  events: [{ type: "commandRefused", message }],
});
export const dungeonUpdated = (
  state: GameState,
  dungeon: DungeonState,
  message: string,
): ApplyResult => ({
  state: { ...state, dungeon },
  events: [{ type: "dungeonUpdated", message }],
  ...(dungeon.pending ? { pendingChoice: dungeon.pending } : {}),
});
