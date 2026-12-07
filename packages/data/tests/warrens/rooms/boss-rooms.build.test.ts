import { expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  loadNormalizedWarrensBossRooms,
  writeNormalizedWarrensBossRooms,
} from "../../../src/warrens/write";
import { warrensBossRoomFileSchema } from "../../../src/warrens/rooms/room";
import roomRaw from "../../../extract/extension/warrens/raw/room.json";

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensBossRooms();

it("Boss 房 normalized 仅含 room:warrens:10–12，且与印刷 BOSS 标签一致", () => {
  rawFileSchema.parse(roomRaw);
  const built = loadNormalizedWarrensBossRooms();
  const file = warrensBossRoomFileSchema.parse(built);
  expect(file.cards.map((c) => c.id)).toEqual([
    "room:warrens:10",
    "room:warrens:11",
    "room:warrens:12",
  ]);
  expect(file.cards.every((c) => c.poolEligible === false)).toBe(true);
  expect(file.cards[0]?.pendingReview.some((line) => line.includes("Poisonous Waters"))).toBe(true);
  expect(file.cards[2]?.pendingReview.some((line) => line.includes("Barricades"))).toBe(true);
});
