import type { RawFile } from "../../shared/extract/raw";
import {
  countTileSemanticIcons,
  hasEffectLineIcons,
  renderTileSemanticLine,
} from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  evilEyeEffectLines,
  approvedEvilEye,
  evilEyeSchema,
} from "./darkest-07-evil-eye-room-tile";

export { evilEyeEffectLines, approvedEvilEye, evilEyeSchema };

export function assertEvilEyeEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p020");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-6).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 20 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(evilEyeEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("EvilEye Room p20来源或效果行漂移");
}

export function assertEvilEyeTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p012")?.faces.front;
  const labels = face?.lines
    .map((l) => renderTileSemanticLine(l.text))
    .filter((l) => l.includes("{area_marker}"))
    .map((l) => l.at(-1));
  if (
    !face ||
    JSON.stringify(labels) !== JSON.stringify(["B", "B", "A", "B", "B"]) ||
    countTileSemanticIcons(face.icons, "area_marker") !== 5
  )
    throw new Error("Evil Eye印刷A/B星标来源漂移");
}
