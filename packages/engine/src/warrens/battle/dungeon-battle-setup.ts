import type { BattleSetup } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { WarrensRoomTile } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import { readExpeditionRoomRegion } from "../../shared/dungeon/expedition-room-catalog";
import { warrensPackSelected, warrensRoomTileBattleAreas } from "../mechanics";
import type { WarrensStygianRoomContext } from "../rooms/stygian-room-effects";
import { applyWarrensRoomEffectBattleAreas } from "../rooms/room-battle-areas";

export function warrensBattleCreationEnabled(
  d: Pick<DungeonState, "contentPacks" | "questDistribution" | "monsterPool">,
  tile: Pick<WarrensRoomTile, "location" | "geometryVerified">,
): boolean {
  return (
    tile.location === "warrens" &&
    tile.geometryVerified === true &&
    warrensPackSelected(d.contentPacks) &&
    readExpeditionRoomRegion(d) === "warrens"
  );
}

export function warrensBattleAreas(
  tile: WarrensRoomTile,
  enableMechanics: boolean,
  dungeon?: WarrensStygianRoomContext,
) {
  const areas = warrensRoomTileBattleAreas(tile, { warrensMechanics: enableMechanics });
  return enableMechanics ? applyWarrensRoomEffectBattleAreas(areas, dungeon) : areas;
}

export function applyWarrensBattleSetup<T extends BattleSetup>(
  setup: T,
  tile: WarrensRoomTile,
  enableMechanics: boolean,
  dungeon?: WarrensStygianRoomContext,
): T {
  const areas = warrensBattleAreas(tile, enableMechanics, dungeon);
  if (!enableMechanics) return { ...setup, areas };
  return { ...setup, warrensMechanics: true, areas };
}
