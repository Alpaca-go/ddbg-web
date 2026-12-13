import { describe, expect, it } from "vitest";
import { COVE_APPROVED_ROOM_CARDS } from "../../../src/cove/rooms/room-catalog";
import {
  COVE_ALL_ROOM_TILES,
  COVE_APPROVED_ROOM_TILES,
  findCoveRoomTile,
} from "../../../src/cove/tiles/room-tile-catalog";
import { isMatchedCoveTile, selectCoveRoomTile } from "../../../src/cove/tiles/room-tile-selection";

describe("Cove 房间卡与板块选择", () => {
  it("全部 12 面板块可查，01–09 普通房逐一匹配对应板块", () => {
    expect(COVE_ALL_ROOM_TILES).toHaveLength(12);
    expect(COVE_APPROVED_ROOM_TILES).toHaveLength(9);
    for (const card of COVE_APPROVED_ROOM_CARDS) {
      const sel = selectCoveRoomTile(card);
      expect(isMatchedCoveTile(sel)).toBe(true);
      if (isMatchedCoveTile(sel)) {
        expect(sel.tile.roomId).toBe(card.id);
        expect(findCoveRoomTile(card.id)?.id).toBe(sel.tile.id);
      }
    }
  });
});
