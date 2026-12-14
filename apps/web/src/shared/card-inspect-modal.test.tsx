import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardInspectModal } from "./card-inspect-modal";

describe("CardInspectModal", () => {
  it("renders nothing when payload is null", () => {
    expect(renderToStaticMarkup(<CardInspectModal payload={null} onClose={() => {}} />)).toBe("");
  });

  it("renders enlarged card image alongside semantic text and segment rules", () => {
    const html = renderToStaticMarkup(
      <CardInspectModal
        payload={{
          title: "04—Torture Chamber",
          subtitle: "遗迹 · 普通房",
          imageUrl: "/__ddbg-cache/ruins-04.png",
          summaryZh: "进入时高概率触发陷阱与流血判定。",
          textLines: ["Suffer 1 {bleed} 3t or spend {bandages}."],
          segmentLines: [
            [
              { type: "icon", icon: { key: "stress", naming: "confirmed" } },
              { type: "text", text: " +1" },
            ],
          ],
          extraNotes: ["当前战斗板块：4 个区域"],
        }}
        onClose={() => {}}
      />,
    );

    expect(html).toContain('data-testid="card-inspect-modal"');
    expect(html).toContain('src="/__ddbg-cache/ruins-04.png"');
    expect(html).toContain("04—Torture Chamber");
    expect(html).toContain("进入时高概率触发陷阱与流血判定。");
    expect(html).toContain("流血");
    expect(html).toContain("绷带");
    expect(html).toContain("压力");
    expect(html).toContain("当前战斗板块：4 个区域");
  });
});
