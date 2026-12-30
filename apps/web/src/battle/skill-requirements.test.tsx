import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { HeroSkillCardView } from "@ddbg/engine";
import { SkillRequirements } from "./skill-requirements";

describe("SkillRequirements", () => {
  it("renders verified inline semantic badges while preserving printed range and target lines", () => {
    const skill: HeroSkillCardView = {
      id: "hero_skill:h01:p001",
      hero: "Crusader",
      verification: { unverified: false },
      printed_labels: [],
      unlabeled_numbers: [],
      stats_line: null,
      effect_lines: [],
      rules: {
        directAttack: {
          stances: ["aggressive", "defensive"],
          range: 1,
          monsterTargets: 1,
          hit: { threshold: 3, damage: 2 },
          critical: { threshold: 10, damage: 4 },
          onHit: [{ kind: "stun", duration: 1 }],
          ignoresProtection: true,
          targetShuffle: { direction: "push", distance: 1 },
        },
      },
    };

    const html = renderToStaticMarkup(<SkillRequirements skill={skill} />);
    expect(html).toContain('data-testid="skill-requirement-badges"');
    expect(html).toContain("进攻站位");
    expect(html).toContain("防御站位");
    expect(html).toContain("防护 无视");
    expect(html).toContain("眩晕 1 回合");
    expect(html).toContain("位移 Push 1");
    expect(html).toContain("卡面射程：区域距离 1");
    expect(html).toContain("卡面目标：同一区域内最多 1 个目标");
  });

  it("omits range line on self-target skills", () => {
    const selfSkill: HeroSkillCardView = {
      id: "hero_skill:h01:p004",
      hero: "Crusader",
      verification: { unverified: false },
      printed_labels: [],
      unlabeled_numbers: [],
      stats_line: null,
      effect_lines: [],
      rules: {
        buffGuard: {
          stances: ["defensive"],
          selfRange: true,
          heroTargets: 0,
          onUse: [{ kind: "protection", duration: 3 }],
        },
      },
    };

    const html = renderToStaticMarkup(<SkillRequirements skill={selfSkill} />);
    expect(html).toContain("卡面目标：自身");
    expect(html).not.toContain("卡面射程");
    expect(html).toContain("防护 3 回合（自身）");
  });
});
