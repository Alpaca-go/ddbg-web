import type { ApprovedRuinsRoomTile } from "./ruins-room-tile";
import { ruins03RoomTile } from "./ruins-03-healing-fountain-room-tile.build";
import { ruins04RoomTile } from "./ruins-04-spiked-pit-room-tile.build";
import { ruins05RoomTile } from "./ruins-05-beacon-of-light-room-tile.build";
import { ruins06RoomTile } from "./ruins-06-treasure-chamber-room-tile.build";
import { ruins07RoomTile } from "./ruins-07-tomb-of-ancestor-room-tile.build";
import { ruins08RoomTile } from "./ruins-08-invocation-chamber-room-tile.build";
import { ruins09RoomTile } from "./ruins-09-old-abbey-room-tile.build";

// 目录沿用已发布的板块顺序。
const approvedExtraRuinsTiles: readonly ApprovedRuinsRoomTile[] = [
  ruins03RoomTile,
  ruins05RoomTile,
  ruins04RoomTile,
  ruins06RoomTile,
  ruins07RoomTile,
  ruins08RoomTile,
  ruins09RoomTile,
];

/** 正式网页在构建时载入此目录，只打包校验所需的核准面。 */
export default approvedExtraRuinsTiles;
