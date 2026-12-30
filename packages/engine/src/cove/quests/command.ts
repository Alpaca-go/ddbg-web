import { finishQuestProvisionFlow } from "../../shared/dungeon/dungeon-starting-provisions";
import type { ApplyResult, Command, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { gatherCoveWaterSample } from "./p001-test-the-waters-sample";
import { purifyCoveEldritchSign } from "./p005-purify-the-eldritch-signs-purify";
import { coveShipwreckSearch, chooseCoveShipwreckProvision } from "./p014-the-shipwrecks";
import { chooseCovePurifyProvisionFlip } from "./p005-purify-the-eldritch-signs-provision-flip";
import {
  chooseEmbarkTaintedTrinket,
  chooseCoveTaintedTrinketHamletReturn,
  chooseCoveTaintedPurifyQuirk,
  cleanseCoveTaintedTrinket,
} from "./p015-tainted-trinkets";
import { convertResolve } from "../../shared/hamlet/hamlet-return";

export function isCoveQuestAction(command: Command) {
  return (
    command.type === "gatherCoveWaterSample" ||
    command.type === "purifyCoveEldritchSign" ||
    command.type === "coveShipwreckSearch" ||
    command.type === "cleanseCoveTaintedTrinket"
  );
}

export function applyCoveQuestAction(
  state: GameState,
  command: Extract<
    Command,
    {
      type:
        | "gatherCoveWaterSample"
        | "purifyCoveEldritchSign"
        | "coveShipwreckSearch"
        | "cleanseCoveTaintedTrinket";
    }
  >,
): ApplyResult {
  if (command.type === "gatherCoveWaterSample")
    return gatherCoveWaterSample(state, command.actorId);
  if (command.type === "purifyCoveEldritchSign")
    return purifyCoveEldritchSign(state, command.actorId);
  if (command.type === "coveShipwreckSearch") return coveShipwreckSearch(state, command.actorId);
  return cleanseCoveTaintedTrinket(state, command.actorId);
}

export function resolveCoveQuestPending(
  state: GameState,
  command: Command,
): ApplyResult | undefined {
  if (state.dungeon?.pending?.id.startsWith("cove-provision-flip:"))
    return command.type === "resolveChoice"
      ? chooseCovePurifyProvisionFlip(
          state,
          command.choiceId,
          command.optionId,
          finishQuestProvisionFlow,
        )
      : rejectBattleCommand(state, "请先完成 Cove 补给翻 Potion");
  if (state.dungeon?.pending?.id.startsWith("cove-shipwreck-provision:"))
    return command.type === "resolveChoice"
      ? chooseCoveShipwreckProvision(state, command.choiceId, command.optionId)
      : rejectBattleCommand(state, "请先完成 Old Storage 补给选择");
  if (state.dungeon?.pending?.id.startsWith("cove-tainted-pick:"))
    return command.type === "resolveChoice"
      ? chooseEmbarkTaintedTrinket(state, command.choiceId, command.optionId)
      : rejectBattleCommand(state, "请先完成污染饰品出征选择");
  return undefined;
}

export function resolveCoveReturnChoice(
  state: GameState,
  command: Command,
): ApplyResult | undefined {
  if (command.type !== "resolveChoice") return undefined;
  const pendingId = state.dungeon?.pending?.id;
  const resume =
    pendingId?.startsWith("hamlet-quirk:") &&
    state.dungeon?.hamletReturn?.phase === "taintedTrinkets"
      ? chooseCoveTaintedPurifyQuirk
      : pendingId?.startsWith("cove-tainted-return:")
        ? chooseCoveTaintedTrinketHamletReturn
        : undefined;
  if (!resume) return undefined;
  const picked = resume(state, command.choiceId, command.optionId);
  return !picked.pendingChoice && picked.state.dungeon?.hamletReturn?.phase === "converting"
    ? convertResolve(picked)
    : picked;
}
