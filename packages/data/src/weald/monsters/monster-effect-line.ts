import type { WealdMonsterAttack } from "./monster-rulings";

/** Weald R-230／R-263 效果的语义行。Self 和目标由各自的箭头定位。 */
export function wealdMonsterEffectLines(
  entry: Pick<WealdMonsterAttack, "cardId" | "slot" | "effects" | "summon">,
): string[] {
  const lines: string[] = [];
  let line = "";
  let scope: "self" | "target" | undefined;
  if (entry.summon) {
    const name =
      entry.summon.cardId === "monster_medium:weald:p001" ? "Ectoplasm" : "Large Ectoplasm";
    line = `{target_effects}{summon}${entry.summon.count}${name}`;
    scope = "target";
  }
  for (const effect of entry.effects ?? []) {
    const nextScope = effect.type === "damageBonus" ? "target" : effect.scope;
    if (scope === nextScope) line += ",";
    else {
      if (line) lines.push(line);
      line = nextScope === "self" ? "{self_effects}Self" : "{target_effects}";
    }
    scope = nextScope;
    switch (effect.type) {
      case "status":
        line += `${effect.amount ?? ""}{${effect.kind}}${effect.duration}t`;
        break;
      case "stress":
        line += `{stress}+${effect.amount}`;
        break;
      case "disease":
        line += "{disease}";
        break;
      case "shuffle":
        line += `{shuffle}${effect.direction === "push" ? "Push" : "Pull"}${effect.distance}`;
        break;
      case "light":
        line += `{light}${effect.amount > 0 ? "+" : ""}${effect.amount}`;
        break;
      case "heal":
        line += `{heal}${effect.amount}`;
        break;
      case "damageBonus":
        line += `{damage}+${effect.amount}vs{mark}`;
        break;
      default:
        throw new Error(`Weald 效果原语没有印刷位置：${entry.cardId} / ${entry.slot}`);
    }
  }
  if (line) lines.push(line);
  return lines.map((line) => line.replace(/\s+/g, ""));
}

export function wealdMonsterEffectLine(
  entry: Parameters<typeof wealdMonsterEffectLines>[0],
): string {
  return wealdMonsterEffectLines(entry).join("");
}
