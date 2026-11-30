import { monsterEffectLines } from "../../shared/monsters/monster-effect-line";
import type { WealdMonsterAttack } from "./monster-rulings";

/** Weald R-230／R-263 效果与召唤的语义行。 */
export function wealdMonsterEffectLines(
  entry: Pick<WealdMonsterAttack, "cardId" | "slot" | "effects" | "summon">,
): string[] {
  const name =
    entry.summon?.cardId === "monster_medium:weald:p001" ? "Ectoplasm" : "Large Ectoplasm";
  return monsterEffectLines(
    entry.effects ?? [],
    `${entry.cardId} / ${entry.slot}`,
    entry.summon ? `{target_effects}{summon}${entry.summon.count}${name}` : "",
  );
}

export function wealdMonsterEffectLine(
  entry: Parameters<typeof wealdMonsterEffectLines>[0],
): string {
  return wealdMonsterEffectLines(entry).join("");
}
