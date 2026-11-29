import { parseAnnotatedHeroSkillCard } from "../../shared/schema";
import { CORE_HIGHER_SKILL_ROWS } from "./annotations";
import type { NormalizedHeroSkillCard } from "../../shared/schema";
import { lineSignature } from "./annotations/shared";
import { fillStatusPrint } from "./annotations/status-print";

/** R19–21: explicit printed values only; R-089's card-specific correction is excluded. */
export function attachCoreHigherSkills(cards: readonly NormalizedHeroSkillCard[]) {
  return cards.map((card) => {
    const row = CORE_HIGHER_SKILL_ROWS.find((r) => r.id === card.id);
    if (!row) return card;
    const printedText = (template: string) =>
      fillStatusPrint(template, row.flags.annotation_status_effects ?? [], card.id);
    const original = row.original.map(printedText);
    const lines = row.lines.map(printedText);
    if (
      card.name !== row.name ||
      card.level !== row.level ||
      card.verification.unverified ||
      JSON.stringify(card.effect_lines.map(lineSignature)) !== JSON.stringify(original) ||
      card.effect_lines
        .flat()
        .some(
          (s) => s.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(s.icon.naming),
        )
    )
      throw new Error(`${card.id}: higher skill transcription changed (R-048)`);
    const effect_lines = card.effect_lines.map((line, i) => {
      if (lines[i] === original[i]) return line;
      if (lines[i] === original[i]!.replace(/,$/, ""))
        return line.map((s) =>
          s.type === "text" ? { ...s, text: s.text.replace(/,\s*$/, "") } : s,
        );
      return [card.effect_lines[0]![0]!, { type: "text" as const, text: " " }, ...line];
    });
    return parseAnnotatedHeroSkillCard({ ...card, ...row.flags, effect_lines });
  });
}
