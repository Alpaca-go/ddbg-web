import { expect, it } from "vitest";
import {
  basicQuests,
  questsForCampaignLevel,
  questsForContentPacks,
  sandboxEmbarkQuestsForPacks,
} from "../../../../data/src/shared/quests/basic-quests";
import {
  expeditionLocationEmbarkBlockReason,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../../data/src/shared/quests/quest-map-pairing";

const COVE_I_IDS = [
  "quest:cove:p001",
  "quest:cove:p002",
  "quest:cove:p003",
  "quest:cove:p004",
  "quest:cove:p005",
] as const;

const COVE_HIGHER_EMBARKABLE = [
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p013",
  "quest:cove:p014",
  "quest:cove:p015",
] as const;

const COVE_HIGHER_ALL = [
  "quest:cove:p006",
  "quest:cove:p007",
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p010",
  "quest:cove:p011",
  "quest:cove:p012",
  "quest:cove:p013",
  "quest:cove:p014",
  "quest:cove:p015",
] as const;

it("未选 Cove 包时五张不进村庄 I 级混合池与沙盒列表", () => {
  expect(questsForContentPacks(1, ["core"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_I_IDS]),
  );
  expect(questsForContentPacks(1, ["core", "cove"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_I_IDS]),
  );
  expect(questsForCampaignLevel(1).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_I_IDS]),
  );
  expect(sandboxEmbarkQuestsForPacks(["core"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_I_IDS]),
  );
});

it("选了 Cove 包：沙盒列表含五张，村庄 I 级混合池仍不含 Cove", () => {
  const sandboxIds = sandboxEmbarkQuestsForPacks(["core", "cove"]).map((q) => q.id);
  expect(sandboxIds).toEqual(expect.arrayContaining([...COVE_I_IDS, ...COVE_HIGHER_ALL]));
  expect(questsForContentPacks(1, ["core", "cove"]).map((q) => q.id)).not.toEqual(
    expect.arrayContaining([...COVE_I_IDS]),
  );
  for (const level of [2, 3] as const) {
    expect(questsForContentPacks(level, ["core", "cove"]).map((q) => q.id)).not.toEqual(
      expect.arrayContaining([...COVE_HIGHER_ALL]),
    );
  }
});

it("未列入生产路径时仍拒绝；p001–p005 正式路径", () => {
  for (const id of COVE_I_IDS) {
    const quest = basicQuests.find((q) => q.id === id)!;
    expect(quest.expeditionRegion).toBe("cove");
    expect(quest.level).toBe(1);
    expect(expeditionLocationEmbarkBlockReason(quest.expeditionRegion)).toMatch(/正式出征生产路径/);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core"])).toMatch(/正式出征生产路径/);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core", "cove"])).toBeNull();
  }
});

it("p008–p015 底栏满 8：正式生产路径", () => {
  for (const id of COVE_HIGHER_EMBARKABLE) {
    const quest = basicQuests.find((q) => q.id === id)!;
    expect(quest.expeditionRegion).toBe("cove");
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core"])).toMatch(/正式出征生产路径/);
    expect(sandboxExpeditionEmbarkBlockReason("cove", id, ["core", "cove"])).toBeNull();
  }
});
