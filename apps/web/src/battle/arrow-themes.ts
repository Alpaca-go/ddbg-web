import type { HeroSkillCardView } from "@ddbg/engine";

export const arrowThemes = {
  move: { body: "#E8AE32", light: "#FFD65A", shine: "#FFF0B0", dark: "#A35B12", ink: "#321B0B" },
  attack: { body: "#C7372F", light: "#E5523D", shine: "#FF9B77", dark: "#791C17", ink: "#260B09" },
  support: { body: "#55B394", light: "#78D5B0", shine: "#C1F5DB", dark: "#286B56", ink: "#0B2922" },
};
export type Theme = keyof typeof arrowThemes;
export const arrowStyle = {
  reference: 600,
  tail: 1.5,
  shaft: 6,
  trunk: 7,
  branch: 5,
  outline: 1.6,
  glint: 0.9,
  head: 28,
  curvature: 0.18,
  minBend: 12,
  maxBend: 80,
  sourceGap: 3,
  targetGap: 5,
  preview: 0.6,
  shadowX: 3,
  shadowY: 4,
  shadowBlur: 1.3,
  shadowColor: "#0e070394",
  singleMs: 195,
  trunkMs: 100,
  branchMs: 135,
  fadeMs: 120,
  cycleMs: 2000,
  replayMs: 650,
  replayFadeMs: 340,
  fastFactor: 0.5,
};

export function arrowScale(width: number, height: number) {
  return Math.max(0.64, Math.min(1.65, Math.min(width, height) / arrowStyle.reference));
}

// 沿用技能试算显示的效果，未出试算时读规则投影。混合技能按实际作用目标区分。
export function skillTheme(
  skill: Pick<HeroSkillCardView, "rules" | "targetDisease" | "targetNegativeQuirk">,
  effect: string | null | undefined,
  friendly: boolean,
): Theme {
  const r = skill.rules;
  if (effect === "damage") return "attack";
  if (effect === "heal") return "support";
  if (r?.effect) return r.effect === "heal" ? "support" : "attack";
  if (r?.directAttack || r?.control) return "attack";
  if (
    r?.healSupport ||
    r?.buffGuard ||
    r?.target?.heal ||
    r?.target?.support ||
    skill.targetDisease ||
    skill.targetNegativeQuirk
  )
    return "support";
  return friendly ? "support" : "attack";
}
