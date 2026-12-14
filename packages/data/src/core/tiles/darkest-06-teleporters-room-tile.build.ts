import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  teleportersEffectLines,
  approvedTeleporters,
  teleportersSchema,
} from "./darkest-06-teleporters-room-tile";

export { teleportersEffectLines, approvedTeleporters, teleportersSchema };

export function assertTeleportersEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p019");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-3).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 19 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(teleportersEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Teleporters Room p19来源或效果行漂移");
}
