import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  poolOfRebirthEffectLines,
  approvedPoolOfRebirth,
  poolOfRebirthSchema,
} from "./darkest-01-pool-of-rebirth-room-tile";

export { poolOfRebirthEffectLines, approvedPoolOfRebirth, poolOfRebirthSchema };

export function assertPoolOfRebirthEffectSource(rooms: RawFile): void {
  const matches = rooms.cards.filter((card) => card.id === "room:p014");
  const card = matches[0];
  const effectRawLines = card?.faces.front.lines.slice(-6).map((line) => line.text) ?? [];
  if (
    rooms.category !== "room" ||
    matches.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 14 ||
    card.pages.length !== 1 ||
    card.pages[0] !== 14 ||
    renderTileSemanticLine(card.faces.front.lines[0]?.text ?? "") !==
      "{location} 1—Pool of Rebirth" ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines) ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(poolOfRebirthEffectLines)
  )
    throw new Error("Pool of Rebirth对应Room p14身份、来源或效果行漂移");
}
