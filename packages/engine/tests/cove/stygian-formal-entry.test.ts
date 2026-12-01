import { expect, it } from "vitest";
import {
  formalCoveProductionEmbarkAllowed,
  formalCoveStygianProductionEmbarkAllowed,
  formalWealdProductionEmbarkAllowed,
  sandboxExpeditionEmbarkBlockReason,
} from "../../../data/src/core/quests/quest-map-pairing";
import { createCampaignQuest } from "../../src/shared/hamlet/campaign-entry";
import {
  drawInitialQuestOffers,
  initialQuestDrawModes,
} from "../../src/shared/hamlet/initial-quest-draw";
import { readActiveCoveStygianRoom } from "../../src/cove/rooms/stygian-room-effects";
import { readActiveStygianRoom } from "../../src/shared/core/stygian-room-effects";
import { coreParty, coreQuestSources } from "../helpers/core-quest";
import coveCurio from "../../../data/normalized/extension/cove/curio.json";
import coveRoom from "../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../data/src/core/curios/curio";
import { coveRoomFileSchema } from "../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../data/src/cove/monsters/excluded-monsters";
import { createQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { HAMLET_QUEST_DRAW_OPTION } from "../../src/shared/hamlet/hamlet-location-quest-draw";

const packs = ["core", "cove"] as const;
const sources = {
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

it("Cove I–III 正式 Stygian 闸门与包隔离", () => {
  expect(formalCoveStygianProductionEmbarkAllowed("cove", "quest:cove:p001", [...packs])).toBe(true);
  expect(formalCoveProductionEmbarkAllowed("cove", "quest:cove:p001", [...packs])).toBe(true);
  expect(formalCoveStygianProductionEmbarkAllowed("cove", "quest:cove:p006", [...packs])).toBe(true);
  expect(formalCoveStygianProductionEmbarkAllowed("cove", "quest:cove:p015", [...packs])).toBe(true);
  expect(sandboxExpeditionEmbarkBlockReason("cove", "quest:cove:p010", packs)).toBeNull();
  expect(sandboxExpeditionEmbarkBlockReason("cove", "quest:cove:p003", packs)).toBeNull();
  expect(sandboxExpeditionEmbarkBlockReason("cove", "quest:cove:p001", ["core"])).toMatch(/R-272/);
  expect(formalCoveStygianProductionEmbarkAllowed("cove", "quest:cove:p006", ["core"])).toBe(false);
  expect(formalWealdProductionEmbarkAllowed("cove", "quest:cove:p001", [...packs])).toBe(false);
});

it("createCampaignQuest：core+Cove Stygian 首趟与房间替换", () => {
  const modes = initialQuestDrawModes([...packs]);
  expect(modes.some((m) => m.optionId === HAMLET_QUEST_DRAW_OPTION.coveTwo)).toBe(true);
  const draw = drawInitialQuestOffers(17, [...packs], HAMLET_QUEST_DRAW_OPTION.coveTwo);
  const covePick =
    draw.offers.find((id) => id === "quest:cove:p003") ??
    draw.offers.find((id) => id === "quest:cove:p005")!;
  expect(covePick).toBeTruthy();
  const game = createCampaignQuest(
    17,
    covePick,
    "stygian",
    coreParty,
    sources,
    [...packs],
    HAMLET_QUEST_DRAW_OPTION.coveTwo,
  );
  expect(game.dungeon).toMatchObject({
    mode: "stygian",
    stygianRoomRules: "full",
    contentPacks: [...packs],
    gold: 0,
  });
  expect(game.dungeon!.roomCards!.cards.every((c) => /^room:cove:0[1-9]$/.test(c.id))).toBe(true);
  const withRoom = {
    ...game.dungeon!,
    roomCards: {
      ...game.dungeon!.roomCards!,
      active: { roomId: "r-test", cardId: "room:cove:07", blockedReason: "" },
    },
  };
  expect(readActiveCoveStygianRoom(withRoom)?.id).toBe("stygian_room:cove:07");
  const bossDungeon = {
    ...withRoom,
    roomCards: {
      ...withRoom.roomCards!,
      active: { roomId: "r-boss", cardId: "room:cove:11", blockedReason: "" },
    },
  };
  expect(readActiveCoveStygianRoom(bossDungeon)).toBeUndefined();
  expect(readActiveStygianRoom(bossDungeon)).toBeUndefined();
});

it("正式存档：Stygian+Cove 起点严格回放", () => {
  const game = createCampaignQuest(11, "quest:cove:p003", "stygian", coreParty, sources, [...packs]);
  const start = {
    seed: 11,
    questId: "quest:cove:p003" as const,
    mode: "stygian" as const,
    contentPacks: [...packs],
    bossEdgeRooms: true,
    stygianRoomRules: "full" as const,
    party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  };
  const save = createQuestSave(start, [], game, sources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game.dungeon).toMatchObject({
    mode: "stygian",
    stygianRoomRules: "full",
    contentPacks: [...packs],
  });
});
