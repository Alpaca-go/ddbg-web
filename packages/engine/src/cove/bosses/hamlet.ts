import type { HamletEventCard } from "../../../../data/src/core/hamlet/hamlet-event";
import { readActiveBossThreatScript } from "../../core/bosses/threat-passive-runtime";
import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  shamblerDarkSunPreparationDays,
  shamblerDreamlightSkipsEventEffect,
} from "./shambler/shambler-hamlet-runtime";
import { applySirenLuringTunesOnHeroActions } from "./siren/siren-hamlet-luring-tunes";

export { tryShamblerUnfortunateEventsDraw as tryCoveHamletThreatEventDraw } from "./shambler/shambler-hamlet-runtime";

export function readCoveHamletEventTiming(
  dungeon: DungeonState,
  card: HamletEventCard,
  canApply: boolean,
) {
  const script = readActiveBossThreatScript(dungeon);
  const dreamlightSkip = script ? shamblerDreamlightSkipsEventEffect(script, card) : false;
  const ready = canApply && !dreamlightSkip;
  const preparationDays =
    ready || dreamlightSkip
      ? script
        ? shamblerDarkSunPreparationDays(script, card.days!)
        : card.days
      : null;
  return { dreamlightSkip, ready, preparationDays };
}

export function applyCoveHamletHeroActions(state: GameState, haunted: ApplyResult): ApplyResult {
  const luring = applySirenLuringTunesOnHeroActions(haunted.state);
  const luringRefused = luring.events.find((e) => e.type === "commandRefused");
  return luringRefused
    ? rejectBattleCommand(state, luringRefused.message)
    : { ...luring, events: [...haunted.events, ...luring.events] };
}
