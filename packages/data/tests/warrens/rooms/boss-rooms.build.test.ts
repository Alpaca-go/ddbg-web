import { expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { buildWarrensBossRooms } from "../../../src/warrens/rooms/boss-rooms.build";
import {
  loadNormalizedWarrensBossRooms,
  writeNormalizedWarrensBossRooms,
} from "../../../src/warrens/write";
import { warrensBossRoomFileSchema } from "../../../src/warrens/rooms/room";
import roomRaw from "../../../extract/extension/warrens/raw/room.json";
import swinePrince from "../../../normalized/extension/warrens/swine_prince_i.json";
import flesh from "../../../normalized/extension/warrens/flesh_i.json";
import vvulf from "../../../normalized/extension/warrens/vvulf_i.json";
import roomTiles from "../../../normalized/extension/warrens/room_tile_geometry.json";

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensBossRooms();

it("Boss 房 normalized 仅含 room:warrens:10–12，且与印刷 BOSS 标签一致", () => {
  rawFileSchema.parse(roomRaw);
  const built = buildWarrensBossRooms(rawFileSchema.parse(roomRaw));
  const file = warrensBossRoomFileSchema.parse(loadNormalizedWarrensBossRooms());
  expect(file).toEqual(built);
  expect(file.cards.map((c) => c.id)).toEqual([
    "room:warrens:10",
    "room:warrens:11",
    "room:warrens:12",
  ]);
  expect(file.cards.every((c) => c.poolEligible === false)).toBe(true);
  expect(file.cards[0]?.verifiedEffect?.summary).toContain("Poisonous Waters");
  expect(file.cards[0]?.verifiedEffect).toMatchObject({
    runtimeReady: true,
    effectAreaBinding: "confirmed",
  });
  expect(file.cards[1]?.verifiedEffect).toBeNull();
  expect(file.cards[2]?.verifiedEffect).toMatchObject({
    summary: expect.stringContaining("［Wound］"),
    runtimeReady: true,
    effectAreaBinding: "confirmed",
  });
  expect(file.cards.map((c) => c.pendingReview)).toEqual([[], [], []]);
});

it("I 级 Boss 目录引用已核准的专属房及部署板块", () => {
  const rooms = warrensBossRoomFileSchema.parse(loadNormalizedWarrensBossRooms()).cards;
  for (const { tile } of [swinePrince, flesh, vvulf]) {
    expect(rooms.some(({ id }) => id === tile.roomId)).toBe(true);
    expect(roomTiles.tiles.find(({ id }) => id === tile.id)).toMatchObject({
      roomId: tile.roomId,
      geometryVerified: true,
      geometryComplete: true,
      poolEligible: false,
      deployment: { printReview: "verified" },
    });
  }
});
