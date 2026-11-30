import { expect, it } from "vitest";
import {
  basicQuests,
  questsForCampaignLevel,
  questsForContentPacks,
  sandboxEmbarkQuestsForPacks,
} from "../../../data/src/core/quests/basic-quests";
import {
  expeditionLocationEmbarkBlockReason,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../data/src/core/quests/quest-map-pairing";

const COVE_IDS = [
  "quest:cove:p001",
  "quest:cove:p002",
  "quest:cove:p003",
  "quest:cove:p004",
  "quest:cove:p005",
] as const;

it("未选 Cove 包时五张不进村庄 I 级混合池与沙盒列表", () => {
  expect(questsForContentPacks(1, ["core"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_IDS]),
  );
  expect(questsForContentPacks(1, ["core", "cove"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_IDS]),
  );
  expect(questsForCampaignLevel(1).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_IDS]),
  );
  expect(sandboxEmbarkQuestsForPacks(["core"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_IDS]),
  );
});

it("选了 Cove 包：沙盒列表含五张，村庄 I 级混合池仍不含 Cove", () => {
  const sandboxIds = sandboxEmbarkQuestsForPacks(["core", "cove"]).map((q) => q.id);
  expect(sandboxIds).toEqual(expect.arrayContaining([...COVE_IDS]));
  expect(questsForContentPacks(1, ["core", "cove"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_IDS]),
  );
});

it("未列入生产路径时仍拒绝；p001–p005 正式路径（R-272）", () => {
  for (const id of COVE_IDS) {
    const quest = basicQuests.find((q) => q.id === id)!;
    expect(quest.expeditionRegion).toBe("cove");
    expect(quest.level).toBe(1);
    expect(expeditionLocationEmbarkBlockReason(quest.expeditionRegion)).toMatch(/R-272/);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core"])).toMatch(/R-272/);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core", "cove"])).toBeNull();
  }
});
