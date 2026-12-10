import { expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { buildWarrensBossRooms } from "../../../src/warrens/rooms/boss-rooms.build";
import {
  loadNormalizedWarrensBossRooms,
  writeNormalizedWarrensBossRooms,
} from "../../../src/warrens/write";
import { warrensBossRoomFileSchema } from "../../../src/warrens/rooms/room";
import roomRaw from "../../../extract/extension/warrens/raw/room.json";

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
  expect(file.cards.every((c) => c.verifiedEffect !== null)).toBe(true);
  expect(file.cards[0]?.verifiedEffect?.summary).toContain("Poisonous Waters");
  expect(file.cards[0]?.verifiedEffect).toMatchObject({
    runtimeReady: true,
    effectAreaBinding: "confirmed",
  });
  expect(file.cards[0]?.pendingReview).toEqual([]);
  expect(file.cards[1]?.pendingReview.some((line) => line.includes("Flesh Boss 房"))).toBe(true);
  expect(file.cards[2]?.verifiedEffect).toMatchObject({
    summary: expect.stringContaining("［Wound］"),
    runtimeReady: true,
    effectAreaBinding: "confirmed",
  });
  expect(file.cards[2]?.pendingReview.some((line) => line.includes("Barricades"))).toBe(false);
});
