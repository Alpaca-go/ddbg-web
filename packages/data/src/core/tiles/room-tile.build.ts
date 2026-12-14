import { assertFanaticTileLabels } from "./ruins-13-fanatic-room-tile.build";
import { approvedFanaticRoom } from "./ruins-13-fanatic-room-tile";
import { assertCollectorTileLabels } from "./ruins-12-collector-room-tile.build";
import { approvedCollectorRoom } from "./ruins-12-collector-room-tile";
import { assertProphetTileLabels } from "./ruins-11-prophet-room-tile.build";
import { approvedProphetRoom } from "./ruins-11-prophet-room-tile";
import { approvedNecromancerRoom } from "./ruins-10-necromancer-room-tile";
import { approvedAncestorRoom } from "./darkest-12-ancestor-room-tile";
import { assertMammothCystTileLabels } from "./darkest-11-mammoth-cyst-room-tile.build";
import { approvedMammothCystRoom } from "./darkest-11-mammoth-cyst-room-tile";
import { assertShufflingHorrorTileLabels } from "./darkest-10-shuffling-horror-room-tile.build";
import { approvedShufflingHorrorRoom } from "./darkest-10-shuffling-horror-room-tile";
import { assertTemplarsRoomTileLabels } from "./darkest-09-templars-room-tile.build";
import { approvedTemplarsRoom } from "./darkest-09-templars-room-tile";
import { approvedTempleOfTheChosen } from "./darkest-08-temple-of-the-chosen-room-tile.build";
import { approvedEvilEye, assertEvilEyeTileLabels } from "./darkest-07-evil-eye-room-tile.build";
import { approvedTeleporters } from "./darkest-06-teleporters-room-tile.build";
import { approvedEldritchPowerChamber } from "./darkest-05-eldritch-power-chamber-room-tile.build";
import { approvedToxicChamber } from "./darkest-04-toxic-chamber-room-tile.build";
import { approvedEldritchVault } from "./darkest-03-eldritch-vault-room-tile.build";
import { approvedHallOfAscension } from "./darkest-02-hall-of-ascension-room-tile.build";
import type { RawFile } from "../../shared/extract/raw";
import { approvedTortureChamber } from "./ruins-02-torture-chamber-room-tile.build";
import { approvedExtraRuinsTiles } from "./approved-ruins-tiles.build";
import { approvedPoolOfRebirth } from "./darkest-01-pool-of-rebirth-room-tile.build";
import { roomTileGeometryFileSchema, type RoomTileGeometryFile } from "./room-tile";
import { approvedRoomTileGeometry } from "./ruins-01-ritual-chamber-room-tile.build";

/** 不解析颜色 / 图标计数 / footer；未获批 raw 页不输出几何。 */
export function buildRoomTileGeometry(raw: RawFile): RoomTileGeometryFile {
  assertProphetTileLabels(raw);
  assertCollectorTileLabels(raw);
  assertFanaticTileLabels(raw);
  assertEvilEyeTileLabels(raw);
  assertTemplarsRoomTileLabels(raw);
  assertShufflingHorrorTileLabels(raw);
  assertMammothCystTileLabels(raw);
  const tiles = [
    approvedRoomTileGeometry,
    approvedTortureChamber,
    ...approvedExtraRuinsTiles,
    approvedPoolOfRebirth,
    approvedHallOfAscension,
    approvedEldritchVault,
    approvedToxicChamber,
    approvedEldritchPowerChamber,
    approvedTeleporters,
    approvedEvilEye,
    approvedTempleOfTheChosen,
    approvedTemplarsRoom,
    approvedShufflingHorrorRoom,
    approvedMammothCystRoom,
    approvedAncestorRoom,
    approvedNecromancerRoom,
    approvedProphetRoom,
    approvedCollectorRoom,
    approvedFanaticRoom,
  ];
  for (const tile of tiles) {
    const matches = raw.cards.filter((card) => card.id === tile.rawId);
    const card = matches[0];
    const face = card?.faces[tile.source.face];
    if (
      raw.category !== "dungeon_tile" ||
      raw.kind !== "sheet" ||
      matches.length !== 1 ||
      !card ||
      card.source_set !== "base" ||
      card.pages.length !== 1 ||
      card.pages[0] !== tile.source.page ||
      !face ||
      face.file !== tile.source.file ||
      face.page !== tile.source.page ||
      !face.spans.some((span) => span.t === ("number" in tile ? String(tile.number) : "1"))
    )
      throw new Error("获批 Room Tile 的 raw ID / 来源 / 页码 / 编号漂移，拒绝生成");
    for (const marker of [
      ...tile.unresolvedMarkers,
      ...(tile.deployment?.markers ?? []),
      ...("specialRegions" in tile ? tile.specialRegions : []),
    ]) {
      if ("iconId" in marker && !face.icons.some((icon) => icon.iconId === marker.iconId))
        throw new Error("未确认标记在来源页缺失，拒绝生成");
    }
    if (face.icons.length === 0) throw new Error("来源页缺少图标，拒绝生成");
  }
  return roomTileGeometryFileSchema.parse({
    schema: "ddbg-room-tile-geometry-v0",
    category: "room_tile_geometry",
    tiles,
  });
}
