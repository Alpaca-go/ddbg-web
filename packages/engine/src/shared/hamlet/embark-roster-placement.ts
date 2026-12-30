import {
  aggregateLitHeroSkillStanceCounts,
  type HeroSkillCardView,
  type SkillStance,
} from "../../core/heroes/hero-skill";
import { preferredEmbarkStanceFromLitCounts } from "./embark-roster-slots";

export * from "./embark-roster-slots";

export function preferredEmbarkStanceFromSelectedSkills(
  skills: readonly Pick<HeroSkillCardView, "top_row_icons">[],
): SkillStance {
  return preferredEmbarkStanceFromLitCounts(aggregateLitHeroSkillStanceCounts(skills));
}
