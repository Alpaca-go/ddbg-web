import { resolveGlyphEffect } from "../../shared/dictionary/glyph-map";
import type { RawFile } from "../../shared/extract/raw";
import { renderSemanticLines } from "../../shared/icons";
import {
  stygianRoomIdentity,
  stygianReviewedEffects,
  stygianRoomsSchema,
  validateStygianRoomNames,
} from "./stygian-rooms";
import { buildRooms } from "./room.build";

function renderSemanticText(text: string): string {
  return text.replace(/\{icon:([0-9a-f]{10})\}/g, (raw, iconId: string) => {
    const resolved = resolveGlyphEffect(iconId);
    return resolved.kind === "semantic" ? `{${resolved.effect.key}}` : raw;
  });
}

/** 保留印刷转录，并附加已核准的逐卡效果。 */
export function buildStygianRooms(raw: RawFile, standardRaw: RawFile) {
  if (raw.category !== "stygian_room" || raw.cards.length !== 17)
    throw new Error("需要完整17张Stygian房间卡");
  const file = stygianRoomsSchema.parse({
    schema: "ddbg-stygian-rooms-v1",
    cards: [...raw.cards]
      .sort((a, b) => a.faces.front.page - b.faces.front.page)
      .map((card) => {
        const front = card.faces.front,
          back = card.faces.back;
        const identity = stygianRoomIdentity(front.page);
        if (card.source_set !== "base" || card.copies !== 1 || !back || back.page !== front.page)
          throw new Error("Stygian房间来源/份数/双面页码不一致");
        const lines = front.lines.map((l) => l.text);
        const titles = lines
          .map((l) => l.replace(/\{icon:[^}]+\}/g, "").trim())
          .filter((l) => /^\d+—/.test(l));
        if (titles.length !== 1 || !titles[0]!.startsWith(`${identity.number}—`))
          throw new Error("Stygian房间标题编号不一致");
        const page = front.page;
        const reviewedEffect = stygianReviewedEffects[page];
        if (!reviewedEffect) throw new Error(`缺少已核对的 Stygian 房间效果：${card.id}`);
        const semanticPrinted = renderSemanticText(lines.join(" "));
        if (
          (page === 2 &&
            !semanticPrinted.includes(
              "can’t heal or be healed. Heroes ending their turn here suffer 1 {wound} /Hero Level.",
            )) ||
          (page === 10 &&
            !semanticPrinted.includes(
              "{stress} +2 and {heal} 3 per Negative Quirk. Special Room Effect: Once the Room is cleared, Heroes can suffer {stress} +4 each, to revive a dead Hero and place them in the Stagecoach.",
            )) ||
          (page === 16 &&
            (!semanticPrinted.includes("take a Negative Quirk and a {disease}") ||
              !semanticPrinted.includes("their turn here suffer {stress} +3.")))
        )
          throw new Error(`Stygian 房间核准效果的来源文字漂移：${card.id}`);
        return {
          name: titles[0]!.replace(/^\d+—/, "").trim(),
          copies: 1,
          ...identity,
          printedLines: renderSemanticLines(lines),
          reviewedEffect,
          source: { front: front.file, back: back.file, page: front.page },
        };
      }),
  });
  validateStygianRoomNames(file, buildRooms(standardRaw));
  return file;
}
