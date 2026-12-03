import { TEMPLARS_SPIKE_AREAS, TEMPLARS_SPIKES } from "./darkest-09-templars-spikes";
import { printIcon, printLine, printSourceIcon } from "../../shared/print-icons";
import type { RawFile } from "../../shared/extract/raw";
import { ROOM_FRONT } from "../rooms/room";

export function assertTemplarsRoomTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p013")?.faces.front;
  if (
    !face ||
    face.icons.filter(
      (i) =>
        i.iconId === printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p013:front:14"),
    ).length !== TEMPLARS_SPIKE_AREAS.length ||
    TEMPLARS_SPIKE_AREAS.some(({ min, max }) => !face.spans.some((s) => s.t === `${min}-${max}`))
  )
    throw new Error("Templars Room 五个尖刺星标或印刷编号漂移");
}

export const templarsRoomEffectLines = [
  printLine("{print:area_marker@223} Spikes: Heroes {print:shuffle@548} or ending their"),
  printLine(
    `move here take {print:damage@434} ${TEMPLARS_SPIKES.damage} and Bleed ${TEMPLARS_SPIKES.bleed.amount} {print:bleed@48} ${TEMPLARS_SPIKES.bleed.duration}t.`,
  ),
] as const;

export function assertTemplarsRoomEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p022");
  const card = cards[0];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 22 ||
    JSON.stringify(card.faces.front.lines.slice(-2).map((l) => l.text)) !==
      JSON.stringify(templarsRoomEffectLines) ||
    [
      printIcon("area_marker", 223),
      printIcon("shuffle", 548),
      printIcon("damage", 434),
      printIcon("bleed", 48),
    ].some((id) => !card.faces.front.icons.some((i) => i.iconId === id))
  )
    throw new Error("Templars Room p22 来源或效果行漂移");
}
