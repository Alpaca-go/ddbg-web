import type { GameState } from "../shared/core/command";
import type { WarrensRoomTile } from "../../../data/src/warrens/tiles/room-tile-geometry";
import { withTeleporterAdjacency } from "../core/rooms/darkest-06-teleporters-battle";
import type { BattleArea } from "../shared/battle/battle";

export function warrensPackSelected(packs: readonly string[] | undefined): boolean {
  return packs?.includes("warrens") === true;
}

export function warrensMechanicsActive(state: GameState): boolean {
  return (
    warrensPackSelected(state.dungeon?.contentPacks) && state.battle?.warrensMechanics === true
  );
}

/** 从已核实 Warrens 板块投影战斗区域。 */
export function warrensRoomTileBattleAreas(
  tile: Pick<
    WarrensRoomTile,
    "geometryVerified" | "areas" | "edges" | "zeroCapacityAreas" | "number"
  >,
  options: { readonly warrensMechanics: boolean },
): readonly BattleArea[] {
  if (tile.geometryVerified !== true) throw new Error("Warrens 房间几何尚未核实");
  const zeroSet = new Set(tile.zeroCapacityAreas);
  const areas = tile.areas.map((area) => ({
    id: area.id,
    capacity: area.capacity,
    elevation: area.elevation,
    ...(options.warrensMechanics && (area.zeroCapacity === true || zeroSet.has(area.id))
      ? { zeroCapacity: true as const }
      : {}),
    adjacent: tile.edges
      .filter(
        (edge) =>
          !edge.blocked && !edge.cornerOnly && (edge.from === area.id || edge.to === area.id),
      )
      .map((edge) => (edge.from === area.id ? edge.to : edge.from))
      .sort(),
  }));
  return withTeleporterAdjacency(areas);
}
