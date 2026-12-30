import type { BattleSetup } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoveRoomTileGeometry } from "../../../../data/src/cove/tiles/room-tile-geometry";
import { covePackSelected, coveRoomTileBattleAreas } from "../mechanics";
import { applyCoveRoomEffectBattleAreas } from "../rooms/room-battle-areas";
import { readExpeditionRoomRegion } from "../../shared/dungeon/expedition-room-catalog";

export function coveBattleCreationEnabled(
  d: Pick<DungeonState, "contentPacks" | "monsterPool" | "questDistribution">,
  tile: Pick<CoveRoomTileGeometry, "location" | "geometryVerified">,
): boolean {
  return (
    tile.location === "cove" &&
    tile.geometryVerified === true &&
    covePackSelected(d.contentPacks) &&
    readExpeditionRoomRegion(d) === "cove"
  );
}

type CoveRoomContext = Pick<
  DungeonState,
  "roomCards" | "mode" | "stygianRoomRules" | "contentPacks"
>;

export function coveBattleAreas(
  tile: CoveRoomTileGeometry,
  enableMechanics: boolean,
  dungeon?: CoveRoomContext,
) {
  const areas = coveRoomTileBattleAreas(tile, { coveMechanics: enableMechanics });
  return enableMechanics ? applyCoveRoomEffectBattleAreas(areas, dungeon) : areas;
}

/** 在 createBattleState 入参校验通过后，叠加 Cove 零容量等区域投影。 */
export function applyCoveBattleSetup<T extends BattleSetup>(
  setup: T,
  tile: CoveRoomTileGeometry,
  enableMechanics: boolean,
  dungeon?: CoveRoomContext,
): T {
  const areas = coveBattleAreas(tile, enableMechanics, dungeon);
  if (!enableMechanics) return { ...setup, areas };
  return {
    ...setup,
    coveMechanics: true,
    areas,
  };
}
