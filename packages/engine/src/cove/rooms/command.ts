import type { ApplyResult, Command, GameState } from "../../shared/core/command";
import type { BattleState } from "../../shared/battle/battle";
import { resolveRoomProvision } from "./room-provision";
import { readActiveCoveRoomEffect } from "./room-active-effect";
import { coveMechanicsActive } from "../mechanics";
import { coveStashSearch } from "./cove-03-the-hoarders-battle";
import { coveUnearth } from "./cove-04-buried-treasures-battle";
import { coveHideout } from "./cove-06-lairs-in-tunnels-hideout-battle";
import { coveOldStorageSearch } from "./cove-07-shipwreck-battle";
import { coveBlessedIdol } from "./cove-05-twin-idols-battle";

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
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  if (command.type === "coveStashSearch") return coveStashSearch(state, command.actorId, mode);
  if (command.type === "coveUnearth") return coveUnearth(state, command.actorId, mode);
  if (command.type === "coveHideout") return coveHideout(state, command.actorId, mode);
  if (command.type === "coveOldStorageSearch")
    return coveOldStorageSearch(state, command.actorId, mode);
  return coveBlessedIdol(state, command.actorId, mode);
}

export function isCoveRoomChoice(pending: NonNullable<BattleState["pending"]>) {
  return pending.type === "coveHideoutProvision" || pending.type === "coveOldStorageProvision";
}

export function resolveCoveRoomChoice(
  state: GameState,
  type: "coveHideoutProvision" | "coveOldStorageProvision",
  optionId: string,
): ApplyResult {
  return resolveRoomProvision(state, optionId, type);
}

/** 复用房间命令的付费前检查，不掷骰、不抽牌。 */
export function readCoveRoomAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (!coveMechanicsActive(state) || turn?.type !== "hero") return;
  const effect = readActiveCoveRoomEffect(state.dungeon);
  const action = (
    type: Parameters<typeof applyCoveRoomAction>[1]["type"],
    areas: readonly string[],
    label: string,
  ) => {
    const command = { type, actorId: turn.actorId };
    const check = applyCoveRoomAction(state, command, "validate");
    return {
      command,
      areas,
      label,
      disabledReason: check.events.find((e) => e.type === "commandRefused")?.message,
    };
  };
  switch (effect?.kind) {
    case "stash":
      return action(
        "coveStashSearch",
        [effect.areaId],
        "搜索藏匿处 Stash（2 行动，+10 金）" +
          (effect.searchWoundsPerDungeonLevel
            ? " · 伤口 +" + effect.searchWoundsPerDungeonLevel + " × 地牢等级"
            : ""),
      );
    case "unearth":
      return action(
        "coveUnearth",
        effect.areaIds,
        "挖掘 Unearth（1 行动，消耗 1 把铲子抽饰品）" +
          (effect.searchStress ? " · 压力 +" + effect.searchStress : ""),
      );
    case "twinIdols":
      return effect.blessedIdolActionCost
        ? action(
            "coveBlessedIdol",
            [effect.blessedIdolAreaId],
            "祈福 Blessed Idol（1 行动，获得正面怪癖）",
          )
        : undefined;
    case "lairsInTunnels":
      return action(
        "coveHideout",
        [effect.hideoutAreaId],
        "搜寻藏身处 Hideout（1 行动，自选 1 份补给）",
      );
    case "oldStorage":
      return action(
        "coveOldStorageSearch",
        effect.areaIds,
        "搜索旧仓库 Old Storage（1 行动，掷骰）" +
          (effect.searchStress ? " · 压力 +" + effect.searchStress : ""),
      );
  }
}
