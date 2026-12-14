import { TEMPLARS_SPIKE_AREAS, TEMPLARS_SPIKES } from "./darkest-09-templars-spikes";
import type { RawFile } from "../../shared/extract/raw";
import {
  countTileSemanticIcons,
  hasEffectLineIcons,
  renderTileSemanticLine,
} from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export function assertTemplarsRoomTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p013")?.faces.front;
  if (
    !face ||
    countTileSemanticIcons(face.icons, "area_d10_marker") !== TEMPLARS_SPIKE_AREAS.length ||
    TEMPLARS_SPIKE_AREAS.some(
      ({ min, max }) =>
        !face.spans.some((s) => s.t === `${min}-${max}`) ||
        !face.lines.some(
          (l) => renderTileSemanticLine(l.text) === `{area_d10_marker} ${min}-${max}`,
        ),
    )
  )
    throw new Error("Templars Room 五个尖刺星标或印刷编号漂移");
}

export const templarsRoomEffectLines = [
  "{area_marker} Spikes: Heroes {shuffle} or ending their",
  `move here take {damage} ${TEMPLARS_SPIKES.damage} and Bleed ${TEMPLARS_SPIKES.bleed.amount} {bleed} ${TEMPLARS_SPIKES.bleed.duration}t.`,
] as const;

export function assertTemplarsRoomEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p022");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-2).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 22 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(templarsRoomEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Templars Room p22 来源或效果行漂移");
}
