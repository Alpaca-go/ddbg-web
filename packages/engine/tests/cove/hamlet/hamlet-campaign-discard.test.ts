import { expect, it } from "vitest";
import {
  SANDBOX_COVE_EMBARK_QUEST_IDS,
  SANDBOX_WEALD_EMBARK_QUEST_IDS,
  questsForCampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import { advanceCampaignLevel } from "../../../src/shared/hamlet/hamlet-campaign";
import { naturalHamletStart } from "../../helpers/guild-quest";
import { coreQuestSources } from "../../helpers/core-quest";
import type { GameState } from "../../../src/shared/core/command";

function preparationReady(game: GameState): GameState {
  const d = game.dungeon!;
  return {
    ...game,
    dungeon: {
      ...d,
      pending: null,
      hamlet: {
        ...d.hamlet!,
        phase: "preparationComplete",
        remainingDays: 0,
        actedHeroes: [],
        visitedBuildings: [],
        heroOrder: [],
        caretaker: null,
        blockedBuildings: d.hamlet!.weekBlockedBuildings ?? [],
        active: null,
      },
    },
  };
}

it("勾选 Cove 包时 I→II 预览弃置剩余 Cove I 任务", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: ["core", "cove"],
      pending: null,
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  for (const id of SANDBOX_COVE_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
});

it("未选 Cove 包时 I→II 不把 Cove I 任务写入 discardedQuests", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: ["core"],
      pending: null,
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  expect(discarded.some((id) => id.startsWith("quest:cove:"))).toBe(false);
  expect(discarded).toEqual(
    expect.arrayContaining(questsForCampaignLevel(1).map((quest) => quest.id)),
  );
});

it("勾选 Weald+Cove 时 I→II 同时弃置两地剩余 I 任务", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: ["core", "weald", "cove"],
      pending: null,
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  for (const id of SANDBOX_WEALD_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
  for (const id of SANDBOX_COVE_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
});

it("仅 Weald 包时 I→II 路径不含 Cove 弃置（与改前一致）", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: ["core", "weald"],
      pending: null,
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  for (const id of SANDBOX_WEALD_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
  expect(discarded.some((id) => id.startsWith("quest:cove:"))).toBe(false);
});
