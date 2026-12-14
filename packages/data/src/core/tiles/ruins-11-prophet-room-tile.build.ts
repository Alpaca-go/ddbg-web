import type { RawFile } from "../../shared/extract/raw";
import { renderTileSemanticLine, stripIconTokens } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

const PROPHET_D10_RANGES = ["4", "3", "1-2", "6", "5", "7-8", "10", "9"] as const;

export function assertProphetRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p011");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  const d10Markers = middle
    .map(renderTileSemanticLine)
    .filter((l) => l.startsWith("{area_d10_marker} "))
    .map((l) => l.slice("{area_d10_marker} ".length));
  const allowedMiddleText = new Set<string>(["", "11", ...PROPHET_D10_RANGES]);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 11 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 11—Prophet Room" ||
    lines.at(-1) !== "BOSS" ||
    !middle.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 11") ||
    JSON.stringify(d10Markers) !== JSON.stringify(PROPHET_D10_RANGES) ||
    middle.some((l) => !allowedMiddleText.has(stripIconTokens(l)))
  )
    throw new Error("Prophet Room p11来源或无额外卡文记录漂移");
}

export function assertProphetTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p006")?.faces.front;
  if (!face) throw new Error("先知橙色标记与印刷编号漂移");
  const lines = face.lines.map((l) => l.text);
  const d10Matches = lines
    .map((l) => l.match(/^\{icon:([a-f0-9]{10})\}\s+(1-2|7-8|10|[3-69])$/))
    .filter((m): m is RegExpMatchArray => m !== null);
  const markerIconIds = new Set(d10Matches.map((m) => m[1]!));
  const markerId = d10Matches[0]?.[1];
  const allowedText = new Set<string>(["", "11", ...PROPHET_D10_RANGES]);
  if (
    !lines.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 11") ||
    markerIconIds.size !== 1 ||
    !markerId ||
    JSON.stringify(d10Matches.map((m) => m[2])) !== JSON.stringify(PROPHET_D10_RANGES) ||
    face.icons.filter((i) => i.iconId === markerId).length !== 8 ||
    lines.some((l) => !allowedText.has(stripIconTokens(l)))
  )
    throw new Error("先知橙色标记与印刷编号漂移");
}
