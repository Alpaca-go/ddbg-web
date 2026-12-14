import { expect, it } from "vitest";
import {
  loadIconEffectsCatalog,
  requireIconEffect,
} from "../../../src/shared/dictionary/icon-effects";

it("Blight 图标的中文统一为腐蚀，英文标识保持不变且全表不含旧译名", () => {
  const blight = requireIconEffect("blight");
  expect(blight.display.en).toBe("Blight");
  expect(blight.display.zh).toBe("腐蚀");
  expect(blight.display.summaryZh).toContain("腐蚀");
  expect(JSON.stringify(loadIconEffectsCatalog())).not.toContain("\u67af\u840e");
});
