import type { RawFile } from "../../shared/extract/raw";
import { renderTileSemanticLine, stripIconTokens } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export function assertFanaticRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p013");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 13 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 13—Fanatic Room" ||
    lines.at(-1) !== "BOSS" ||
    !middle.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 13") ||
    middle.some((l) => !["", "13"].includes(stripIconTokens(l)))
  )
    throw new Error("Fanatic Room p13来源或无额外卡文记录漂移");
}

export function assertFanaticTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p007")?.faces.front;
  if (!face) throw new Error("狂热者高地、部署与印刷编号漂移");
  const lines = face.lines.map((l) => l.text);
  if (
    !lines.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 13") ||
    !lines.some((l) => renderTileSemanticLine(l) === "{stance_ranged} {stance_support}") ||
    face.icons.length === 0 ||
    lines.some((l) => !["", "13"].includes(stripIconTokens(l)))
  )
    throw new Error("狂热者高地、部署与印刷编号漂移");
}
