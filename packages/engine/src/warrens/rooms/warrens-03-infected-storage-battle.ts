import type { ApplyResult, GameState } from "../../shared/core/command";
import { beginWarrensRoomAction } from "./room-actions";

/** 03 Infected Storage（Trash Search）房间交互入口。 */
export function beginInfectedStorageTrashSearch(state: GameState, actorId: string): ApplyResult {
  return beginWarrensRoomAction(state, actorId, "trashSearch");
}
