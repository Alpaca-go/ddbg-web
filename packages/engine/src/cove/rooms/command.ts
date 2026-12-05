import type { ApplyResult, Command, GameState } from "../../shared/core/command";
import type { BattleState } from "../../shared/battle/battle";
import { coveStashSearch } from "./battle-stash";
import { coveUnearth } from "./battle-unearth";
import { coveHideout, resolveCoveHideoutProvision } from "./battle-hideout";
import { coveOldStorageSearch, resolveCoveOldStorageProvision } from "./battle-old-storage";
import { coveBlessedIdol } from "./battle-twin-idols";

export function isCoveRoomAction(command: Command) {
  return (
    command.type === "coveStashSearch" ||
    command.type === "coveUnearth" ||
    command.type === "coveHideout" ||
    command.type === "coveOldStorageSearch" ||
    command.type === "coveBlessedIdol"
  );
}

export function applyCoveRoomAction(
  state: GameState,
  command: Extract<
    Command,
    {
      type:
        | "coveStashSearch"
        | "coveUnearth"
        | "coveHideout"
        | "coveOldStorageSearch"
        | "coveBlessedIdol";
    }
  >,
): ApplyResult {
  if (command.type === "coveStashSearch") return coveStashSearch(state, command.actorId);
  if (command.type === "coveUnearth") return coveUnearth(state, command.actorId);
  if (command.type === "coveHideout") return coveHideout(state, command.actorId);
  if (command.type === "coveOldStorageSearch") return coveOldStorageSearch(state, command.actorId);
  return coveBlessedIdol(state, command.actorId);
}

export function isCoveRoomChoice(pending: NonNullable<BattleState["pending"]>) {
  return pending.type === "coveHideoutProvision" || pending.type === "coveOldStorageProvision";
}

export function resolveCoveRoomChoice(
  state: GameState,
  type: "coveHideoutProvision" | "coveOldStorageProvision",
  optionId: string,
): ApplyResult {
  if (type === "coveHideoutProvision") return resolveCoveHideoutProvision(state, optionId);
  return resolveCoveOldStorageProvision(state, optionId);
}
