import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardContentPack } from "../../../src/shared/content-packs";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { warrensRoomFileSchema } from "../../../src/warrens/rooms/room";
import { buildWarrensRooms } from "../../../src/warrens/rooms/room.build";
import {
  loadNormalizedWarrensRooms,
  writeNormalizedWarrensRooms,
} from "../../../src/warrens/write";
import swinePrince from "../../../normalized/extension/warrens/swine_prince_i.json";
import flesh from "../../../normalized/extension/warrens/flesh_i.json";
import vvulf from "../../../normalized/extension/warrens/vvulf_i.json";
import roomTiles from "../../../normalized/extension/warrens/room_tile_geometry.json";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensRooms();

const built = loadNormalizedWarrensRooms();

describe("Warrens 十二张房间（九普通房 + 三 Boss 房）", () => {
  it("重建结果与提交的 normalized 文件一致", () => {
    expect(warrensRoomFileSchema.parse(read("normalized/extension/warrens/room.json"))).toEqual(
      built,
    );
  });

  it("均属 warrens 命名空间，包含九张普通房与三张 Boss 房", () => {
    expect(built.cards).toHaveLength(12);
    for (const card of built.cards) {
      expect(cardContentPack(card)).toBe("warrens");
    }
    const normal = built.cards.filter((c) => !c.boss);
    const boss = built.cards.filter((c) => c.boss);
    expect(normal).toHaveLength(9);
    expect(boss.map((c) => c.id)).toEqual([
      "room:warrens:10",
      "room:warrens:11",
      "room:warrens:12",
    ]);
    expect(boss.every((c) => c.poolEligible === false)).toBe(true);
  });

  it("九张普通房均发布房间效果和区域绑定", () => {
    const normal = built.cards.filter((c) => !c.boss);
    for (const card of normal) {
      expect(card.verifiedEffect).toMatchObject({
        runtimeReady: true,
        effectAreaBinding: "confirmed",
      });
      expect(card.pendingReview).toEqual([]);
    }
    const room1 = normal.find((c) => c.number === 1)!;
    expect(room1.name).toBe("Putrid Cellar");
    expect(room1.verifiedEffect?.summary).toContain("补给");
    expect(room1.printedLines.join(" ")).not.toMatch(/suffer \+1/);
    const room5 = normal.find((c) => c.number === 5)!;
    expect(room5.verifiedEffect?.summary).toContain("Putrid Sewerage");
    expect(room5.verifiedEffect?.summary).toContain("Shinies");
  });

  it("三张 Boss 房与印刷 BOSS 标签、效果及 I 级 Boss 部署板块一致", () => {
    const raw = rawFileSchema.parse(read("extract/extension/warrens/raw/room.json"));
    const out = buildWarrensRooms(raw);
    const boss = out.cards.filter((c) => c.boss);
    expect(boss[0]?.verifiedEffect?.summary).toContain("Poisonous Waters");
    expect(boss[0]?.verifiedEffect).toMatchObject({
      runtimeReady: true,
      effectAreaBinding: "confirmed",
    });
    expect(boss[1]?.verifiedEffect).toBeNull();
    expect(boss[2]?.verifiedEffect).toMatchObject({
      summary: expect.stringContaining("［Wound］"),
      runtimeReady: true,
      effectAreaBinding: "confirmed",
    });
    expect(boss.map((c) => c.pendingReview)).toEqual([[], [], []]);
    for (const { tile } of [swinePrince, flesh, vvulf]) {
      expect(boss.some(({ id }) => id === tile.roomId)).toBe(true);
      expect(roomTiles.tiles.find(({ id }) => id === tile.id)).toMatchObject({
        roomId: tile.roomId,
        geometryVerified: true,
        geometryComplete: true,
        poolEligible: false,
        deployment: { printReview: "verified" },
      });
    }
  });
});
