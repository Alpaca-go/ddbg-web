import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";
import {
  eldritchVaultEffectLines,
  approvedEldritchVault,
  eldritchVaultSchema,
} from "./darkest-03-eldritch-vault-room-tile";

export { eldritchVaultEffectLines, approvedEldritchVault, eldritchVaultSchema };

export function assertEldritchVaultEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p016");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-4).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 16 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(eldritchVaultEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Eldritch Vault Room p16来源或效果行漂移");
}
