import type { MonsterEffectPlan } from "../../core/monsters/monster-effects";

/** 从核准原语生成效果行，按作用范围分行。 */
export function monsterEffectLines(
  effects: MonsterEffectPlan["effects"],
  location: string,
  initialTargetLine = "",
): string[] {
  const lines: string[] = [];
  let line = initialTargetLine;
  let scope: "self" | "target" | undefined = line ? "target" : undefined;
  for (const effect of effects) {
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
        throw new Error(`怪物效果原语没有印刷位置：${location}`);
    }
  }
  if (line) lines.push(line);
  return lines.map((line) => line.replace(/\s+/g, ""));
}
