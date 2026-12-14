import type { RawFile } from "../../shared/extract/raw";
import { renderTileSemanticLine, stripIconTokens } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export function assertAncestorRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p025");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 25 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 12—Ancestor Room" ||
    lines.at(-1) !== "BOSS" ||
    middle.some((l) => !["", "12"].includes(stripIconTokens(l)))
  )
    throw new Error("Ancestor Room p25来源或无额外卡文记录漂移");
}
