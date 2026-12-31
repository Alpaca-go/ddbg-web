import type { DungeonState, PendingChoice } from "@ddbg/engine";
/** 用于对照已掷骰面。实际可消耗的物资仍取自当前决定。 */
export function hazardSupply(face: string) {
  if (face === "rubble" || face === "trap") return "tool";
  if (face === "hunger") return "food";
  if (face === "curio" || face === "darkness") return "torch";
}

export function focusedRoll(d: DungeonState, choice: PendingChoice | null | undefined) {
  const active = activeExplorationRoll(d, choice);
  if (
    choice?.id.startsWith("dungeon-die:") &&
    choice.options.some(
      (o) => d.exploration?.rolls?.find((r) => r.id === o.id)?.face !== active?.face,
    )
  )
    return;
  return active;
}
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
