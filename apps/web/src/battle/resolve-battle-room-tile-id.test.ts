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
