import { describe, expect, it } from "vitest";
import coveStygian from "../../../../data/normalized/extension/cove/stygian_rooms.json";
import coveRoom from "../../../../data/normalized/extension/cove/room.json";
import wealdStygian from "../../../../data/normalized/extension/weald/stygian_rooms.json";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { coveStygianRoomsSchema } from "../../../../data/src/cove/rooms/stygian-rooms";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { readActiveStygianRoom } from "../../../src/shared/core/stygian-room-effects";
import { readActiveCoveStygianRoom } from "../../../src/cove/rooms/stygian-room-effects";
import { readActiveWealdStygianRoom } from "../../../src/weald/rooms/stygian-room-effects";
import type { GameState } from "../../../src/shared/core/command";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import coveCurio from "../../../../data/normalized/extension/cove/curio.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";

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

function stygianCoveDungeon(roomCardId: string) {
  return {
    phase: "inBattle",
    mode: "stygian",
    stygianRoomRules: "full",
    contentPacks: [...packs],
    heroes: [],
    roomCards: { active: { roomId: "R1", cardId: roomCardId, blockedReason: "" } },
  } as unknown as NonNullable<GameState["dungeon"]>;
}

describe("Cove Stygian 出征替换（包隔离、保留普通卡 id）", () => {
  it("同一房间再次读取时不受上次结果变更的影响", () => {
    const d = stygianCoveDungeon("room:cove:01");
    const room = readActiveCoveStygianRoom(d)!;
    const original = structuredClone(room);
    Object.assign(room.reviewedEffect, { kind: "test" });
    expect(readActiveCoveStygianRoom(d)).toEqual(original);
  });

  const built = coveStygianRoomsSchema.parse(coveStygian);

  it("目录九张均为 expeditionRoomPoolEligible: false 且无裁定编号残留", () => {
    expect(built.cards.every((c) => c.expeditionRoomPoolEligible === false)).toBe(true);
  });

  it("Stygian + Cove + full 时按 replacesCardId 返回印刷卡", () => {
    const d = stygianCoveDungeon("room:cove:03");
    expect(readActiveCoveStygianRoom(d)?.id).toBe("stygian_room:cove:03");
    expect(readActiveStygianRoom(d)?.id).toBe("stygian_room:cove:03");
    expect(readActiveCoveStygianRoom(d)?.name).toBe("The Hoarders");
  });

  it("未选 Cove 包或未开启 Stygian 房间规则或非 Stygian 时不启用", () => {
    const d = stygianCoveDungeon("room:cove:02");
    expect(readActiveCoveStygianRoom({ ...d, contentPacks: ["core"] })).toBeUndefined();
    expect(readActiveCoveStygianRoom({ ...d, stygianRoomRules: undefined })).toBeUndefined();
    expect(readActiveCoveStygianRoom({ ...d, mode: "radiant" })).toBeUndefined();
    expect(readActiveStygianRoom({ ...d, contentPacks: ["core"] })).toBeUndefined();
  });

  it("Weald 目录不被 Cove 污染；Cove 房 id 不触发 Weald 替换", () => {
    const d = stygianCoveDungeon("room:cove:01");
    expect(readActiveWealdStygianRoom(d)).toBeUndefined();
    expect(wealdStygian.cards.some((c) => c.id.startsWith("stygian_room:cove:"))).toBe(false);
  });

  it("出征房间牌堆仍为标准 room:cove:01–09，不含 Stygian 实体卡", () => {
    const game = createCoreDungeonQuest(
      31,
      "quest:cove:p003",
      "stygian",
      coreParty,
      coveSources,
      true,
      "full",
      packs,
    );
    const ids = game.dungeon!.roomCards!.cards.map((c) => c.id);
    expect(ids.every((id) => /^room:cove:0[1-9]$/.test(id))).toBe(true);
    expect(ids.some((id) => id.startsWith("stygian_room:"))).toBe(false);
    const activeDungeon = {
      ...game.dungeon!,
      roomCards: {
        ...game.dungeon!.roomCards!,
        active: { roomId: "r0", cardId: "room:cove:05", blockedReason: "" },
      },
    };
    expect(readActiveStygianRoom(activeDungeon)?.id).toBe("stygian_room:cove:05");
  });
});
