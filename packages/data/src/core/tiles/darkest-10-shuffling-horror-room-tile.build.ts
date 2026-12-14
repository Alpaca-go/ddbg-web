import type { RawFile } from "../../shared/extract/raw";
import {
  countTileSemanticIcons,
  renderTileSemanticLine,
  stripIconTokens,
} from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export function assertShufflingHorrorRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p023");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 23 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 10—Shuffling Horror Room" ||
    lines.at(-1) !== "BOSS" ||
    middle.some((l) => !["", "10"].includes(stripIconTokens(l)))
  )
    throw new Error("Shuffling Horror Room p23来源或无额外卡文记录漂移");
}

export function assertShufflingHorrorTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p013")?.faces.back;
  if (!face || countTileSemanticIcons(face.icons, "high_ground") !== 2)
    throw new Error("Shuffling Horror Room两个高地图标漂移");
}
