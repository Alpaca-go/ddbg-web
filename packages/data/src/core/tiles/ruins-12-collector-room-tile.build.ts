import { resolveGlyphEffect } from "../../shared/dictionary/glyph-map";
import type { RawFile } from "../../shared/extract/raw";
import { renderTileSemanticLine, stripIconTokens } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export function assertCollectorRoomSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p012");
  const card = cards[0];
  const lines = card?.faces.front.lines.map((l) => l.text) ?? [];
  const middle = lines.slice(1, -1);
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 12 ||
    renderTileSemanticLine(lines[0] ?? "") !== "{location} 12—Collector Room" ||
    lines.at(-1) !== "BOSS" ||
    !middle.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 12") ||
    !middle.some(
      (l) => renderTileSemanticLine(l) === "{loot_token} ! {loot_token} ! {loot_token} !",
    ) ||
    middle.some((l) => !["", "12", "! ! !"].includes(stripIconTokens(l)))
  )
    throw new Error("Collector Room p12来源或无额外卡文记录漂移");
}

export function assertCollectorTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p007")?.faces.back;
  if (!face) throw new Error("收藏家三宝箱、叹号与印刷编号漂移");
  const lines = face.lines.map((l) => l.text);
  const lootIcons = face.icons.filter((i) => {
    const resolved = resolveGlyphEffect(i.iconId);
    return resolved.kind === "semantic" && resolved.effect.key === "loot_token";
  });
  if (
    !lines.some((l) => renderTileSemanticLine(l) === "{occupancy_limit} 12") ||
    !lines.some(
      (l) =>
        renderTileSemanticLine(l) ===
        "{loot_token} {loot_token} ! {loot_token} {loot_token} ! {loot_token} {loot_token} !",
    ) ||
    lootIcons.length !== 6 ||
    lines.some((l) => !["", "12", "! ! !"].includes(stripIconTokens(l)))
  )
    throw new Error("收藏家三宝箱、叹号与印刷编号漂移");
}
