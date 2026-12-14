import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  hallOfAscensionEffectLines,
  approvedHallOfAscension,
  hallOfAscensionSchema,
} from "./darkest-02-hall-of-ascension-room-tile";

export { hallOfAscensionEffectLines, approvedHallOfAscension, hallOfAscensionSchema };

export function assertHallOfAscensionEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p015");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-3).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 15 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(hallOfAscensionEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Hall of Ascension Room p15来源或效果行漂移");
}
