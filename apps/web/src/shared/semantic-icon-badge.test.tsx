import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  formatStatusStackLabel,
  iconBadgeTone,
  SemanticIconBadge,
  SemanticTextLines,
  statusStackTooltip,
} from "./semantic-icon-badge";

describe("SemanticIconBadge 与 SemanticTextLines", () => {
  it("按表 A 角色与语义配色并输出中文规则浮层，自动忽略 art_ignore 标记", () => {
    expect(iconBadgeTone("bleed", "effect")).toBe("crimson");
    expect(iconBadgeTone("blight", "effect")).toBe("blight");
    expect(iconBadgeTone("buff", "effect")).toBe("gold");
    expect(iconBadgeTone("debuff", "effect")).toBe("violet");
    expect(iconBadgeTone("guard", "effect")).toBe("steel");
    expect(iconBadgeTone("potion", "resource")).toBe("resource");
    expect(iconBadgeTone(null)).toBe("unverified");

    const html = renderToStaticMarkup(
      <SemanticTextLines
        lines={[
          "Heroes in this Area suffer 1 {blight} 3t and {stress} +1.",
          "{self_plate}Spend a {potion} or {unverified_icon}.",
        ]}
      />,
    );

    expect(html).toContain("[腐蚀]");
    expect(html).toContain("sem-badge--blight");
    expect(html).toContain("data-tooltip=");
    expect(html).toContain("[压力]");
    expect(html).toContain("sem-badge--violet");
    expect(html).toContain("[药水]");
    expect(html).toContain("sem-badge--resource");
    expect(html).toContain("[未核实图标]");
    expect(html).toContain("sem-badge--unverified");
    expect(html).not.toContain("self_plate");
  });

  it("支持非括号徽章与额外说明，并格式化带伤害值的状态堆叠与规则提示", () => {
    const html = renderToStaticMarkup(
      <SemanticIconBadge
        iconKey="bleed"
        bracketed={false}
        extraHint="抗性：持续时间 -1t（最低 1t）"
      />,
    );
    expect(html).toContain(">流血</span>");
    expect(html).toContain("抗性：持续时间 -1t（最低 1t）");

    expect(formatStatusStackLabel({ kind: "bleed", remaining: 3, amount: 2 })).toBe(
      "流血 2 · 3 回合",
    );
    expect(formatStatusStackLabel({ kind: "guard", remaining: 2 })).toBe("守护 2 回合");
    expect(statusStackTooltip({ kind: "blight", remaining: 2, amount: 3 })).toContain(
      "腐蚀 (Blight) 3点 · 剩余 2 回合",
    );
  });
});
