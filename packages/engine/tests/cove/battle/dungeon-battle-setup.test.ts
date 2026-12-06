import { describe, expect, it } from "vitest";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import coveRooms from "../../../../data/normalized/extension/cove/room.json";
import {
  applyCoveBattleSetup,
  coveBattleCreationEnabled,
} from "../../../src/cove/battle/dungeon-battle-setup";
import { COVE_ROOM_TILE_GEOMETRIES } from "../../../src/cove/tiles/room-tile-catalog";
import {
  coveRoomCardFromUnknown,
  selectCoveRoomTile,
} from "../../../src/cove/tiles/room-tile-selection";
import { readExpeditionRoomTile } from "../../../src/shared/dungeon/expedition-room-tile";
import type { BattleSetup } from "../../../src/shared/battle/battle";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";

const roomCards = coveRooms.cards;
const tileOne = COVE_ROOM_TILE_GEOMETRIES.find((t) => t.number === 1)!;
const tileFive = COVE_ROOM_TILE_GEOMETRIES.find((t) => t.number === 5)!;
const cardOne = roomCards.find((c) => c.id === "room:cove:01")!;
const cardFive = roomCards.find((c) => c.id === "room:cove:05")!;

const minimalSetup = (): BattleSetup => ({
  light: 5,
  skills: [],
  entities: [],
  monsters: [],
  areas: [],
});

const coveQuestDist = basicQuests.find((q) => q.id === "quest:cove:p001")!.distribution;
const coveDungeon = {
  contentPacks: ["core", "cove"] as const,
  questDistribution: coveQuestDist,
  monsterPool: { location: "cove" as const },
} as unknown as Pick<
  DungeonState,
  "contentPacks" | "monsterPool" | "questDistribution" | "roomCards" | "mode" | "stygianRoomRules"
>;

describe("selectCoveRoomTile", () => {
  it("tileId 与房间身份不一致时不进入 matched", () => {
    const picked = selectCoveRoomTile(cardFive, "room_tile:cove:99");
    expect(picked).toMatchObject({
      status: "refused",
      reason: expect.stringMatching(/房间身份与已记录板块不一致/),
    });
  });

  it("房间身份与板块目录一致时指到对应板块（01–09 已签署）", () => {
    expect(tileOne.geometryVerified).toBe(true);
    const picked = selectCoveRoomTile(cardOne, "room_tile:cove:01");
    expect(picked).toMatchObject({ status: "matched", tile: tileOne });
    expect(coveRoomCardFromUnknown(cardOne)?.id).toBe("room:cove:01");
  });
});

describe("readExpeditionRoomTile", () => {
  it("Cove 出征且选包时走 selectCoveRoomTile", () => {
    const result = readExpeditionRoomTile(cardOne, {
      ...coveDungeon,
      roomCards: { active: { tileId: "room_tile:cove:01" } },
    } as DungeonState);
    expect(result).toMatchObject({ status: "matched" });
  });

  it("未选 Cove 包时不走 Cove 选板", () => {
    const result = readExpeditionRoomTile(cardOne, {
      contentPacks: ["core"],
      questDistribution: coveQuestDist,
      roomCards: { active: { tileId: "room_tile:cove:01" } },
    } as unknown as DungeonState);
    expect(result.status).toBe("refused");
    if (result.status === "refused")
      expect(result.reason).not.toMatch(/Cove 房间身份与已记录板块不一致/);
  });
});

describe("coveBattleCreationEnabled", () => {
  it("未核实几何不开启 mechanics", () => {
    const unverified = { ...tileFive, geometryVerified: false as const };
    expect(coveBattleCreationEnabled(coveDungeon, unverified)).toBe(false);
  });

  it("缺 Cove 包不开启", () => {
    const verifiedFixture = { ...tileOne, geometryVerified: true as const };
    expect(
      coveBattleCreationEnabled({ ...coveDungeon, contentPacks: ["core"] }, verifiedFixture),
    ).toBe(false);
  });

  it("Cove 包 + 核实几何 + Cove 出征区域时开启", () => {
    const verifiedFixture = { ...tileOne, geometryVerified: true as const };
    expect(coveBattleCreationEnabled(coveDungeon, verifiedFixture)).toBe(true);
  });
});

describe("applyCoveBattleSetup", () => {
  const verifiedTileOne = { ...tileOne, geometryVerified: true as const };

  it("未启用 mechanics 时不标 coveMechanics、不叠房间效果", () => {
    const result = applyCoveBattleSetup(minimalSetup(), verifiedTileOne, false, {
      roomCards: { active: { cardId: "room:cove:01", roomId: "r", blockedReason: "" } },
      contentPacks: ["core", "cove"],
      mode: "radiant",
    } as unknown as Pick<DungeonState, "roomCards" | "contentPacks" | "mode">);
    expect(result.coveMechanics).toBeUndefined();
    expect(result.areas.every((a) => !a.coveCircleOfProtection)).toBe(true);
  });

  it("mechanics 启用时投影区域并叠 01 特殊区", () => {
    const result = applyCoveBattleSetup(minimalSetup(), verifiedTileOne, true, {
      roomCards: { active: { cardId: "room:cove:01", roomId: "r", blockedReason: "" } },
      contentPacks: ["core", "cove"],
      mode: "radiant",
    } as unknown as Pick<DungeonState, "roomCards" | "contentPacks" | "mode">);
    expect(result.coveMechanics).toBe(true);
    expect(result.areas.some((a) => a.coveCircleOfProtection)).toBe(true);
  });
});
