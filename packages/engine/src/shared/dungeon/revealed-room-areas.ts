import { coveBattleAreas, coveBattleCreationEnabled } from "../../cove/battle/dungeon-battle-setup";
import {
  warrensBattleAreas,
  warrensBattleCreationEnabled,
} from "../../warrens/battle/dungeon-battle-setup";
import { wealdBattleCreationEnabled } from "../../weald/battle/dungeon-battle-setup";
import { wealdRoomTileBattleAreas } from "../../weald/mechanics";
import { roomTileBattleAreas } from "../battle/room-tile-areas";
import { stygianRoomBattleAreas } from "../core/stygian-room-effects";
import type { DungeonState } from "./dungeon";
import { objectiveRoomBattleAreas } from "./dungeon-objective";
import { readExpeditionRoomTile } from "./expedition-room-tile";

export function coreRoomAreas(d: DungeonState, tile: Parameters<typeof roomTileBattleAreas>[0]) {
  const areas = stygianRoomBattleAreas(roomTileBattleAreas(tile), d);
  return d.darkest ? areas : objectiveRoomBattleAreas(areas, d);
}

/** 只投影当前已翻开且匹配成功的普通板块。无需生成部署、试抽怪物或启动战斗。 */
export function revealedRoomAreas(d: DungeonState) {
  const active = d.roomCards?.active;
  if (!active?.tileId || active.roomId !== d.position) return [];
  const card = d.roomCards?.cards.find((c) => c.id === active.cardId);
  if (!card || card.boss) return [];
  const selected = readExpeditionRoomTile(card, d, active.tileId);
  if (selected.status !== "matched") return [];
  const { tile } = selected;
  switch (tile.location) {
    case "weald":
      return wealdRoomTileBattleAreas(tile, {
        wealdMechanics: wealdBattleCreationEnabled(d, tile),
      });
    case "cove":
      return coveBattleAreas(tile, coveBattleCreationEnabled(d, tile), d);
    case "warrens":
      return warrensBattleAreas(tile, warrensBattleCreationEnabled(d, tile), d);
    default:
      return coreRoomAreas(d, tile);
  }
}
