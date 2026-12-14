import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  eldritchPowerChamberEffectLines,
  approvedEldritchPowerChamber,
  eldritchPowerChamberSchema,
} from "./darkest-05-eldritch-power-chamber-room-tile";

export {
  eldritchPowerChamberEffectLines,
  approvedEldritchPowerChamber,
  eldritchPowerChamberSchema,
};

export function assertEldritchPowerChamberEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p018");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-4).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 18 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(eldritchPowerChamberEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Eldritch Power Chamber Room p18来源或效果行漂移");
}
