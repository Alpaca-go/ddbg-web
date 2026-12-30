import { compileMonsterEffectPlan } from "../../../shared/core/monster-effect-plan";
import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import { wealdMonsterEffectLine } from "../../../../../data/src/weald/monsters/monster-effect-line";
import type { MonsterEffectPlan } from "../../../../../data/src/shared/monsters/monster-effects";
import { hagHigherPrintedFaceForRuntimeId } from "./hag-higher-content";
import { hagIPrintedFaceForRuntimeId } from "./hag-i-content";
import { projectHagCombatFaces } from "./hag-i-projection";

/** 核准技能提供 Self Pull 和命中，入锅由专用原语处理。 */
export function readHagIIntoPotAttack(card: MonsterCardView, skill: MonsterSkillView) {
  const face = hagIPrintedFaceForRuntimeId(card.id) ?? hagHigherPrintedFaceForRuntimeId(card.id);
  const rule = face?.skills.find((entry) => entry.slot === skill.slot);
  const pull = rule?.effects.find((effect) => effect.kind === "selfPull");
  if (
    !face ||
    face.role !== "hag" ||
    !rule ||
    !pull ||
    !rule.effects.some((effect) => effect.kind === "putInCauldron") ||
    !skill.hagIntoPot ||
    skill.name !== rule.name ||
    skill.target !== "Closest" ||
    card.life !== face.life ||
    card.verification.unverified
  )
    return { status: "refused" as const, reason: "Into the Pot 技能身份与核准记录不符" };
  const projected = projectHagCombatFaces([face], {
    hag: card.id,
    empty: "",
    full: "",
  })[0]!.skills.find((entry) => entry.slot === rule.slot)!;
  const effects: MonsterEffectPlan["effects"] = [
    { type: "shuffle", scope: "self", direction: "pull", distance: pull.distance },
  ];
  const compiled = compileMonsterEffectPlan(
    {
      id: `${card.id}:skill${rule.slot}`,
      hero: null,
      verification: card.verification,
      printed_labels: projected.printed_labels,
      unlabeled_numbers: projected.unlabeled_numbers,
      stats_line: projected.lines[0]!,
      effect_lines: [projected.effect_lines[0]!],
    },
    {
      source: "print_front",
      signatures: [wealdMonsterEffectLine({ cardId: card.id, slot: rule.slot, effects })],
      effects,
    },
  );
  return compiled.status === "refused" ? compiled : { ...compiled, hagIntoPot: true as const };
}
