import type { HeroSkillCardView } from "../../heroes/hero-skill";
import { NECROMANCER_ATTACKS } from "../../../../../data/src/core/bosses/necromancer/necromancer";

/** 旧战斗目录缺少结构化技能时，识别原有的整行格式。 */
export function readLegacyNecromancerSkill(view: HeroSkillCardView): HeroSkillCardView | null {
  const entry = NECROMANCER_ATTACKS.find(({ id, slot }) => view.id === `${id}:skill${slot}`);
  const push = entry?.effects?.find((effect) => effect.type === "shuffle");
  if (!entry || !push || !entry.summonName) return null;
  const pressure = entry.effects?.find((effect) => effect.type === "stress");
  const includesSelfPlate = entry.level !== 1 && entry.slot === 2;
  const summon = entry.summonName.replace(/\s/g, "");
  if (view.verification.unverified || view.effect_lines.length !== (pressure ? 2 : 1)) return null;
  const line = view.effect_lines[0]!;
  const signature = line
    .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
    .join("")
    .replace(/\s/g, "");
  if (
    signature !==
      `{self_effects}${includesSelfPlate ? "{self_plate}" : ""}Self{shuffle}Push${push.distance}{target_effects}{summon}${summon}` ||
    view.effect_lines
      .flat()
      .some(
        (s) => s.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(s.icon.naming),
      )
  )
    return null;
  const target = line.findIndex((s) => s.type === "icon" && s.icon.key === "target_effects");
  const self = line
    .slice(0, target)
    .filter((s) => s.type !== "icon" || s.icon.key !== "self_plate");
  if (pressure) {
    const stress = view.effect_lines[1]!;
    if (
      stress
        .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
        .join("")
        .replace(/\s/g, "") !== `{stress}+${pressure.amount}`
    )
      return null;
    // 无 Crit / 无伤害；保留 Acc，目标压力复用既有注解，不创建虚拟伤害图标。
    if (
      view.printed_labels.length !== 1 ||
      view.printed_labels[0]?.label !== "Acc" ||
      view.printed_labels[0].value !== entry.attack.acc
    )
      return null;
    return {
      ...view,
      effect_lines: [self, [line[target]!, ...stress]],
      rules: {
        ...view.rules,
        target: {
          ...view.rules?.target,
          stress: { lineIndex: 1, amount: pressure.amount, source: "print_front" },
        },
      },
    };
  }
  return { ...view, effect_lines: [self] };
}
