import type { RawFile } from "../../shared/extract/raw";
import {
  countTileSemanticIcons,
  renderTileSemanticLine,
  stripIconTokens,
} from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

const MAMMOTH_D10_RANGES = ["3-4", "1-2", "5-6", "9-10", "7-8"] as const;

export function assertMammothCystRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p024");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  const d10Markers = middle
    .map(renderTileSemanticLine)
    .filter((l) => l.startsWith("{area_d10_marker} "))
    .map((l) => l.slice("{area_d10_marker} ".length));
  const allowedMiddleText = new Set<string>(["", "11", ...MAMMOTH_D10_RANGES]);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 24 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 11—Mammoth Cyst Room" ||
    lines.at(-1) !== "BOSS" ||
    JSON.stringify(d10Markers) !== JSON.stringify(MAMMOTH_D10_RANGES) ||
    middle.some((l) => !allowedMiddleText.has(stripIconTokens(l)))
  )
    throw new Error("Mammoth Cyst Room p24来源或无额外卡文记录漂移");
}

export function assertMammothCystTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p014")?.faces.front;
  if (
    !face ||
    countTileSemanticIcons(face.icons, "area_d10_marker") !== 5 ||
    ["1-2", "3-4", "5-6", "7-8", "9-10"].some(
      (label) =>
        !face.lines.some((l) => renderTileSemanticLine(l.text) === `{area_d10_marker} ${label}`),
    )
  )
    throw new Error("Mammoth Cyst Room五个紫星或编号漂移");
}
