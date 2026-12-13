import { describe, expect, it } from "vitest";
import { WARRENS_APPROVED_ROOM_CARDS } from "../../../src/warrens/rooms/room-catalog";
import {
  findWarrensRoomTile,
  WARRENS_ALL_ROOM_TILES,
  WARRENS_APPROVED_ROOM_TILES,
} from "../../../src/warrens/tiles/room-tile-catalog";
import {
  isMatchedWarrensTile,
  selectWarrensRoomTile,
} from "../../../src/warrens/tiles/room-tile-selection";

describe("Warrens 房间卡与板块选择", () => {
  it("全部 12 面板块可查，01–09 普通房逐一匹配对应板块", () => {
    expect(WARRENS_ALL_ROOM_TILES).toHaveLength(12);
    expect(WARRENS_APPROVED_ROOM_TILES).toHaveLength(9);
    for (const card of WARRENS_APPROVED_ROOM_CARDS) {
      const sel = selectWarrensRoomTile(card);
      expect(isMatchedWarrensTile(sel)).toBe(true);
      if (isMatchedWarrensTile(sel)) {
        expect(sel.tile.roomId).toBe(card.id);
        expect(findWarrensRoomTile(card.id)?.id).toBe(sel.tile.id);
      }
    }
  });
});
