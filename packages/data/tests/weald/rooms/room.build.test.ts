import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { roomCatalogSchema } from "../../../src/core/rooms/room";
import { wealdNormalRoomCardSchema, wealdRoomFileSchema } from "../../../src/weald/rooms/room";
import { cardContentPack } from "../../../src/shared/content-packs";
import { buildWealdRooms } from "../../../src/weald/rooms/room.build";
import { writeNormalizedWealdRooms } from "../../../src/weald/write";

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWealdRooms();

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

const raw = rawFileSchema.parse(read("extract/extension/weald/raw/room.json"));
const builtRooms = buildWealdRooms(raw);

describe("Weald 房间卡牌", () => {
  it("可重建 12 张房卡，与发布目录一致", () => {
    expect(builtRooms.cards).toHaveLength(12);
    expect(wealdRoomFileSchema.parse(read("normalized/extension/weald/room.json"))).toEqual(
      builtRooms,
    );
  });

  it("九张普通房间均属 weald 命名空间，核心目录不接纳", () => {
    const normal = builtRooms.cards.filter((card) => !card.boss);
    expect(normal).toHaveLength(9);
    for (const card of normal) {
      expect(cardContentPack(card)).toBe("weald");
      expect(wealdNormalRoomCardSchema.safeParse({ ...card, pendingReview: [] }).success).toBe(
        false,
      );
    }
    expect(roomCatalogSchema.safeParse(normal).success).toBe(false);
  });

  it("三张 Boss 房是 room 卡，poolEligible=false，不进入普通房间牌堆", () => {
    const boss = builtRooms.cards.filter((card) => card.boss);
    expect(boss.map((card) => [card.number, card.name])).toEqual([
      [10, "Hag"],
      [11, "Shrieker"],
      [12, "Brigand Pounder"],
    ]);
    for (const card of boss) {
      expect(card.poolEligible).toBe(false);
      expect(cardContentPack(card)).toBe("weald");
      expect(card.classificationEvidence.some((line) => line.includes("BOSS"))).toBe(true);
    }
    const normalIds = new Set(builtRooms.cards.filter((card) => !card.boss).map((card) => card.id));
    for (const card of boss) expect(normalIds.has(card.id)).toBe(false);
  });
});
