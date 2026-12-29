import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PhaseGuide } from "../../src/shared/phase-guide";
import { FLOW_PHASE_BREADCRUMB } from "../../src/tabletop/phase/flow-phase";

it.each(FLOW_PHASE_BREADCRUMB)(
  "操作指引从 $label 打开，可查阅其他阶段而不改变当前步骤",
  ({ id, label }) => {
    const html = renderToStaticMarkup(
      <PhaseGuide phase={id} selected={id} select={() => {}} lookup={() => {}} />,
    );
    expect(html).toContain("当前阶段 · " + label);
    expect(html).toContain("核心规则书第");
    expect(html).toContain("查看相关图标");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    const elsewhere = renderToStaticMarkup(
      <PhaseGuide phase={id} selected="battle" select={() => {}} lookup={() => {}} />,
    );
    expect(elsewhere).toContain("当前阶段 · " + label);
    expect(elsewhere).toContain("普通战斗打完第四轮");
    expect(elsewhere).toContain("首领战不受四轮限制");
  },
);
