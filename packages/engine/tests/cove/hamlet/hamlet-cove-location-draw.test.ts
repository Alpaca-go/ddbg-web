import { expect, it } from "vitest";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import {
  FORMAL_COVE_HIGHER_TASK_QUEST_IDS,
  SANDBOX_COVE_EMBARK_QUEST_IDS,
  questsForCampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import { applyCommand } from "../../../src/shared/core/command";
import type { GameState } from "../../../src/shared/core/command";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import {
  HAMLET_QUEST_DRAW_OPTION,
  hamletExpansionLocationDrawEnabled,
  legalHamletQuestDrawModes,
  questIdsForLocationDeck,
} from "../../../src/shared/hamlet/hamlet-location-quest-draw";
import { advanceCampaignLevel } from "../../../src/shared/hamlet/hamlet-campaign";
import { naturalHamletStart } from "../../helpers/guild-quest";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";

const packs = ["core", "cove"] as const;
const coveSources = {
  ...coreQuestSources,
  cove: {
    curios: coveCurioFileSchema.parse(coveCurio).cards,
    rooms: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => !card.boss),
    bossRoomSources: coveRoomFileSchema.parse(coveRoom).cards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(coveMedium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  },
};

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

it("仅 Cove 包：I 级 Cove 任务堆为 p001–p005", () => {
  expect(questIdsForLocationDeck("cove", 1, ["core", "cove"])).toEqual(
    SANDBOX_COVE_EMBARK_QUEST_IDS,
  );
  expect(questIdsForLocationDeck("cove", 1, ["core"])).toEqual([]);
});

it("仅 Cove 包：合法抽法含 Cove 抽 2 与遗迹/Cove 各 1", () => {
  const modes = legalHamletQuestDrawModes(1, ["core", "cove"], "quest:p001", []);
  expect(modes.map((m) => m.optionId)).toEqual(
    expect.arrayContaining([
      HAMLET_QUEST_DRAW_OPTION.ruinsTwo,
      HAMLET_QUEST_DRAW_OPTION.coveTwo,
      HAMLET_QUEST_DRAW_OPTION.splitRuinsCove,
    ]),
  );
  expect(modes.map((m) => m.optionId)).not.toContain(HAMLET_QUEST_DRAW_OPTION.wealdTwo);
});

it("core+cove 出征抽牌可出现 Cove 任务", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 42).game);
  const state = {
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: ["core", "cove"] as const,
      seed: 42,
    },
  };
  let offered = applyCommand(state, { type: "offerNextQuest" });
  expect(offered.events.some((e) => e.type === "commandRefused")).toBe(false);
  expect(offered.state.dungeon!.pending!.id.startsWith("hamlet-quest-draw:")).toBe(true);
  const coveTwo = offered.state.dungeon!.pending!.options.find(
    (o) => o.id === HAMLET_QUEST_DRAW_OPTION.coveTwo,
  );
  expect(coveTwo).toBeDefined();
  offered = applyCommand(offered.state, {
    type: "resolveChoice",
    choiceId: offered.state.dungeon!.pending!.id,
    optionId: coveTwo!.id,
  });
  const offers = offered.state.dungeon!.nextQuestOffers ?? [];
  expect(offers).toHaveLength(2);
  expect(
    offers.every((id) => (SANDBOX_COVE_EMBARK_QUEST_IDS as readonly string[]).includes(id)),
  ).toBe(true);
});

it("未选 Cove 包：候选不含 Cove", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const offered = applyCommand(base, { type: "offerNextQuest" });
  const offers = offered.state.dungeon!.nextQuestOffers ?? [];
  if (offered.state.dungeon!.pending?.id.startsWith("hamlet-next-quest:")) {
    expect(offers.every((id) => !id.startsWith("quest:cove:"))).toBe(true);
  }
  expect(
    (offers.length ? offers : []).every((id) => questsForCampaignLevel(1).some((q) => q.id === id)),
  ).toBe(true);
});

it("hamletExpansionLocationDrawEnabled 在 Cove 或 Weald 包时开启", () => {
  expect(hamletExpansionLocationDrawEnabled(["core", "cove"])).toBe(true);
  expect(hamletExpansionLocationDrawEnabled(["core", "weald"])).toBe(true);
  expect(hamletExpansionLocationDrawEnabled(["core"])).toBe(false);
});

it("II/III 级 Cove 地点堆分别为 p006–p010、p011–p015", () => {
  expect(questIdsForLocationDeck("cove", 2, packs)).toEqual(
    FORMAL_COVE_HIGHER_TASK_QUEST_IDS.slice(0, 5),
  );
  expect(questIdsForLocationDeck("cove", 3, packs)).toEqual(
    FORMAL_COVE_HIGHER_TASK_QUEST_IDS.slice(5),
  );
});

it("II 级合法抽法含 Cove 抽 2", () => {
  const modes = legalHamletQuestDrawModes(2, packs, "quest:p006", []);
  expect(modes.map((m) => m.optionId)).toContain(HAMLET_QUEST_DRAW_OPTION.coveTwo);
});

it("I→II 预览弃置剩余 Cove I 任务", () => {
  const base = preparationReady(naturalHamletStart(coreQuestSources, 6).game);
  const advanced = advanceCampaignLevel({
    ...base,
    dungeon: {
      ...base.dungeon!,
      contentPacks: packs,
      pending: null,
    },
  });
  expect(advanced.events.some((e) => e.type === "commandRefused")).toBe(false);
  const discarded = advanced.state.dungeon!.discardedQuests ?? [];
  for (const id of SANDBOX_COVE_EMBARK_QUEST_IDS) {
    expect(discarded).toContain(id);
  }
});

it("createCampaignQuest：core+cove 可正式出征底栏满 8 的 II 级任务", () => {
  const game = createCampaignQuest(
    11,
    "quest:cove:p008",
    "standard",
    coreParty,
    coveSources,
    packs,
  );
  expect(game.dungeon!.campaignLevel).toBe(2);
  expect(game.dungeon!.phase).toBe("awaitingProvisions");
  expect(game.dungeon!.rooms).toHaveLength(8);
});
