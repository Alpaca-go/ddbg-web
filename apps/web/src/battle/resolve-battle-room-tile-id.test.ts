import { tileAnchors } from "./tile-anchors";
import printMap from "../card-art/room-tile-print-art-map.json";
import { describe, expect, it } from "vitest";
import type { GameState } from "@ddbg/engine";
import { resolveBattleRoomTileId } from "./resolve-battle-room-tile-id";

function gameWithTile(tileId?: string): GameState {
  return {
    dungeon: {
      roomCards: {
        active: tileId ? { cardId: "room:ruins:03", tileId } : { cardId: "room:ruins:03" },
      },
    },
  } as GameState;
}

describe("resolveBattleRoomTileId", () => {
  it("prefers dungeon active tileId", () => {
    expect(resolveBattleRoomTileId(gameWithTile("room_tile:ruins:03"), "Healing Fountain")).toBe(
      "room_tile:ruins:03",
    );
  });

  it("先祖形态战优先使用最终战板块", () => {
    const game = gameWithTile("room_tile:darkest:11");
    const final = {
      ...game,
      dungeon: { ...game.dungeon, finalFormSequence: { status: "fighting" } },
    } as GameState;
    expect(resolveBattleRoomTileId(final, "Ancestor Room")).toBe("room_tile:darkest:12");
  });

  it("falls back to room name in geometry catalog", () => {
    expect(resolveBattleRoomTileId({} as GameState, "Beacon of Light")).toBe("room_tile:ruins:05");
  });

  it("maps battle sandbox default tile name to ritual chamber", () => {
    expect(resolveBattleRoomTileId({} as GameState, "Ritual Chamber")).toBe("room_tile:ruins:01");
  });

  it("resolves warrens room names from warrens tile geometry", () => {
    expect(resolveBattleRoomTileId({} as GameState, "Putrid Cellar")).toBe("room_tile:warrens:01");
  });
});

it("每张印刷房间板块的每个区域都有唯一的图内标记", () => {
  expect(Object.keys(tileAnchors)).toHaveLength(printMap.tiles.length);
  for (const tile of printMap.tiles) {
    const points = tileAnchors[tile.tileId]!;
    expect(Object.keys(points).sort(), tile.tileId).toEqual([...tile.areaIds].sort());
    expect(new Set(Object.values(points).map((p) => p.join(","))).size).toBe(tile.areaIds.length);
    expect(
      Object.values(points)
        .flat()
        .every((n) => n > 0 && n < 100),
    ).toBe(true);
  }
});
