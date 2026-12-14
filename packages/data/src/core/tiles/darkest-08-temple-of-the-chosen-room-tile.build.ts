import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  templeOfTheChosenEffectLines,
  approvedTempleOfTheChosen,
  templeOfTheChosenSchema,
} from "./darkest-08-temple-of-the-chosen-room-tile";

export { templeOfTheChosenEffectLines, approvedTempleOfTheChosen, templeOfTheChosenSchema };

export function assertTempleOfTheChosenEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p021");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-4).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 21 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(templeOfTheChosenEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Temple of the Chosen Room p21来源或效果行漂移");
}
