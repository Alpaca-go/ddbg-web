import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurioRowItem } from "../../src/dungeon-sandbox/expedition/curio-row-item";

describe("CurioRowItem", () => {
  it("renders semantic printed icons alongside Chinese summary and Torch protection badge", () => {
    const html = renderToStaticMarkup(
      <ul>
        <CurioRowItem
          row={{
            printed: "1 {blight} 3t",
            effect: { type: "status", kind: "blight", amount: 1, duration: 3 },
            reason: null,
          }}
          protectedByTorch
        />
      </ul>,
    );

    expect(html).toContain("腐蚀");
    expect(html).toContain("sem-badge--blight");
    expect(html).toContain("火把保护");
    expect(html).toContain("火把");
  });

  it("renders positive gold reward without Torch protection badge", () => {
    const html = renderToStaticMarkup(
      <ul>
        <CurioRowItem
          row={{
            printed: "10 {gold}",
            effect: { type: "gold", amount: 10 },
            reason: null,
          }}
          protectedByTorch
        />
      </ul>,
    );

    expect(html).toContain("金币");
    expect(html).not.toContain("火把保护");
  });
});
