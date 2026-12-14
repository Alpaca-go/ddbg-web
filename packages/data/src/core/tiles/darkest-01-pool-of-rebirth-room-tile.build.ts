import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

// 区域星标按对应Room卡解释，经表 B → 表 A 语义核对。
export const poolOfRebirthEffectLines = [
  "{area_marker} : Heroes ending their turn here suffer",
  "{stress} +1 and {heal} 3 per Negative Quirk.",
  "Special Room Effect: Once the Room",
  "is cleared, Heroes can suffer {stress} +4 each,",
  "to revive a dead Hero and place them",
  "in the Stagecoach.",
] as const;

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

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:01"),
  rawId: z.literal("dungeon_tile:p009"),
  roomId: z.literal("room:darkest:01"),
  location: z.literal("darkestDungeon"),
  number: z.literal(1),
  name: z.literal("Pool of Rebirth"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(9),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:01"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(14),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.literal("F"),
      effect: z.literal("poolOfRebirth"),
      status: z.literal("confirmed"),
      printedText: z.string(),
      runtimeReady: z.literal(true),
    }),
  ),
  specialRoomEffect: z.strictObject({ printedText: z.string(), runtimeReady: z.literal(true) }),
  deployment: z.strictObject({
    printReview: z.literal("verified"),
    heroes: placements,
    monsters: placements,
    lootAreas: z.array(z.string()),
    markers: z.array(
      z.strictObject({
        areaId: z.string(),
        semantic: z.string(),
        status: z.literal("confirmed"),
      }),
    ),
  }),
  areas: z.array(
    z.strictObject({
      id: z.string(),
      capacity: z.int().positive(),
      elevation: z.enum(["normal", "high", "low"]),
    }),
  ),
  edges: z.array(
    z.strictObject({
      from: z.string(),
      to: z.string(),
      cornerOnly: z.boolean(),
      blocked: z.boolean(),
    }),
  ),
  unresolvedMarkers: z.array(
    z.strictObject({
      areaId: z.string(),
      iconId: iconIdSchema,
      semantic: z.null(),
    }),
  ),
});

// 获批几何、区域结算及一次性清场复活/免费补位已接通。
export const approvedPoolOfRebirth = tileShape.parse({
  id: "room_tile:darkest:01",
  rawId: "dungeon_tile:p009",
  roomId: "room:darkest:01",
  location: "darkestDungeon",
  number: 1,
  name: "Pool of Rebirth",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 9, face: "front" },
  geometryVerified: true,
  usable: true,
  effectSource: { roomId: "room:darkest:01", file: ROOM_FRONT, page: 14 },
  specialRegions: [
    {
      areaId: "F",
      effect: "poolOfRebirth",
      status: "confirmed",
      printedText: poolOfRebirthEffectLines.slice(0, 2).join(" "),
      runtimeReady: true,
    },
  ],
  specialRoomEffect: {
    printedText: poolOfRebirthEffectLines.slice(2).join(" "),
    runtimeReady: true,
  },
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "L", defensive: "J", ranged: "C", support: "A" },
    monsters: { aggressive: "E", defensive: "K", ranged: "G", support: "I" },
    lootAreas: [],
    markers: [
      ["L", "hero_aggressive_start"],
      ["J", "hero_defensive_start"],
      ["C", "hero_ranged_start"],
      ["A", "hero_support_start"],
      ["E", "monster_aggressive_start"],
      ["K", "monster_defensive_start"],
      ["G", "monster_ranged_start"],
      ["I", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [2, 3, 2, 2, 2, 6, 2, 3, 3, 2, 3, 3].map((capacity, index) => ({
    id: String.fromCharCode(65 + index),
    capacity,
    elevation: index === 6 ? "high" : "normal",
  })),
  edges: [
    ...[
      "A-D",
      "B-C",
      "B-F",
      "C-G",
      "D-E",
      "D-H",
      "E-F",
      "F-G",
      "F-H",
      "F-I",
      "H-J",
      "I-K",
      "I-L",
      "K-L",
    ].map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: false, blocked: false })),
    ...["A-E", "B-E", "B-G", "C-F", "D-F", "E-H", "F-J", "F-K", "G-I"].map((pair) => ({
      from: pair[0],
      to: pair[2],
      cornerOnly: true,
      blocked: false,
    })),
  ],
  unresolvedMarkers: [],
});

// 与既有获批面相同，strictObject投影后锁定整面，不允许扩大本次审批。
const approvedProjection = JSON.stringify(approvedPoolOfRebirth);
export const poolOfRebirthSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移，拒绝改写" });
});
