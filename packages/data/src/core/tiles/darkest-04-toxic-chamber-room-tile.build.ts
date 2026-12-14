import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  toxicChamberEffectLines,
  approvedToxicChamber,
  toxicChamberSchema,
} from "./darkest-04-toxic-chamber-room-tile";

export { toxicChamberEffectLines, approvedToxicChamber, toxicChamberSchema };

export function assertToxicChamberEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p017");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-2).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 17 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(toxicChamberEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Toxic Chamber Room p17来源或效果行漂移");
}
