import { expect, it } from "vitest";
import { upgradeLegacyIconMetadata } from "../../../src/shared/quest/legacy-catalog-rules";

it("R-089 旧含义与 R-056 旧 approval 只按精确旧值升级", () => {
  const oldIcon = {
    key: "debuff",
    meaning_en: "Debuff (R-089 card-specific)",
    meaning_zh: "减益（R-089本卡限定）",
    approval: "R-056",
  };
  expect(upgradeLegacyIconMetadata({ icons: [oldIcon] })).toEqual({
    icons: [{ key: "debuff", meaning_en: "Debuff", meaning_zh: "减益" }],
  });
});

it("其他含义与 approval 保持原样，不洗掉被篡改的快照", () => {
  const changed = {
    meaning_en: "Debuff (tampered)",
    meaning_zh: "减益（R-089本卡限定）",
    approval: "card_position",
  };
  expect(upgradeLegacyIconMetadata(changed)).toEqual(changed);
});
