import type { DungeonState, PendingChoice } from "@ddbg/engine";
export function activeExplorationRoll(d: DungeonState, choice: PendingChoice | null | undefined) {
  const rolls = d.exploration?.rolls;
  if (!choice || !rolls) return;
  if (choice.id.startsWith("dungeon-die:"))
    return rolls.find((r) => !r.resolved && r.id === choice.options[0]?.id);
  if (/^(dungeon-hazard|siren-blank-reroll):/.test(choice.id))
    return rolls.find((r) => !r.resolved && choice.id.endsWith(":" + r.id));
}

export function dungeonChoiceActor(d: DungeonState | undefined) {
  if (!d?.pending) return;
  return d.pending.actorId ?? activeExplorationRoll(d, d.pending)?.heroId;
}
