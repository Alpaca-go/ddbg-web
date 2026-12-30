import type { ApplyResult, GameState } from "../../shared/core/command";
import { coveQuestActive } from "./quest-active";

export function resolveEmbarkTaintedTrinketGaps(state: GameState): ApplyResult | null {
  const d = state.dungeon;
  if (
    !d?.trinkets ||
    !coveQuestActive(d, "quest:cove:p015") ||
    d.phase !== "awaitingProvisions" ||
    d.pending
  )
    return null;
  const heroes = d.heroes.filter((h) => !h.dead);
  const missing = heroes.filter(
    (h) => !d.trinkets!.held.some((t) => t.heroId === h.id && t.tainted),
  );
  if (!missing.length) return null;
  const hero = missing[0]!;
  const options = d.trinkets.held
    .filter((t) => t.heroId === hero.id)
    .map((t) => ({
      id: `taint-held:${t.cardId}`,
      label: `将已装备 ${t.cardId} 标为污染`,
    }));
  if (!options.length) return null;
  const pending = {
    id: `cove-tainted-pick:${d.decision}:${hero.id}`,
    prompt: `${hero.id}：选择一件饰品视为污染（p015）`,
    options,
  };
  return {
    state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
    events: [],
    pendingChoice: pending,
  };
}
