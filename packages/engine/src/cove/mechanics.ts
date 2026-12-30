import type { GameState } from "../shared/core/command";
import { rejectBattleCommand } from "../shared/battle/reject-battle-command";
import type { CoveRoomTileGeometry } from "../../../data/src/cove/tiles/room-tile-geometry";
import { withTeleporterAdjacency } from "../shared/battle/teleporter-adjacency";
import type { BattleArea } from "../shared/battle/battle";
import { shamblerAltarSectionIds } from "./bosses/shambler/shambler-altar-geometry";

function shamblerAltarSectionIdsForTile(
  tile: Pick<CoveRoomTileGeometry, "printedSpecialAreas" | "geometryVerified" | "number">,
): readonly string[] {
  return shamblerAltarSectionIds(tile);
}

export function covePackSelected(packs: readonly string[] | undefined): boolean {
  return packs?.includes("cove") === true;
}

export function coveMechanicsActive(state: GameState): boolean {
  return covePackSelected(state.dungeon?.contentPacks) && state.battle?.coveMechanics === true;
}

/** 从已核实 Cove 板块投影战斗区域；仅 coveMechanics 为 true 时标记零容量。 */
export function coveRoomTileBattleAreas(
  tile: Pick<
    CoveRoomTileGeometry,
    "geometryVerified" | "areas" | "edges" | "zeroCapacityAreas" | "number" | "printedSpecialAreas"
  >,
  options: { readonly coveMechanics: boolean },
): readonly BattleArea[] {
  if (tile.geometryVerified !== true) throw new Error("Cove 房间几何尚未核实");
  const zeroSet = new Set(tile.zeroCapacityAreas);
  const altarSections = new Set(options.coveMechanics ? shamblerAltarSectionIdsForTile(tile) : []);
  const drowningWaters = new Set(
    options.coveMechanics && tile.number === 12
      ? tile.printedSpecialAreas
          .filter((marker) => marker.printed === "橙/红，无字母")
          .map((marker) => marker.areaId)
      : [],
  );
  const areas = tile.areas.map((area) => ({
    id: area.id,
    capacity: area.capacity,
    elevation: area.elevation,
    ...(drowningWaters.has(area.id) ? { monsterAttackAccuracyBonus: 1 as const } : {}),
    ...(altarSections.has(area.id) ? { shamblerAltar: true as const } : {}),
    ...(options.coveMechanics && (area.zeroCapacity === true || zeroSet.has(area.id))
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

export function coveZeroCapacityEndTurnRefusal(state: GameState, actorId: string): string | null {
  if (!coveMechanicsActive(state)) return null;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (!actor || actor.dead) return null;
  const area = battle.areas.find((a) => a.id === actor.areaId);
  if (area?.zeroCapacity === true)
    return "零容量区域不能结束回合，须经该区域穿过（Cove 规则书 Note）";
  return null;
}

export function rejectIfCoveZeroCapacityEndTurn(state: GameState, actorId: string) {
  const reason = coveZeroCapacityEndTurnRefusal(state, actorId);
  return reason ? rejectBattleCommand(state, reason) : null;
}
