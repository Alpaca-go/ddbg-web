import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export const teleportersEffectLines = [
  "Characters can move and attack",
  "between {area_marker} Areas. Heroes moving",
  "through a {area_marker} Area suffer {stress} +1.",
] as const;

export function assertTeleportersEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p019");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-3).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 19 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(teleportersEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Teleporters Room p19来源或效果行漂移");
}

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:06"),
  rawId: z.literal("dungeon_tile:p011"),
  roomId: z.literal("room:darkest:06"),
  location: z.literal("darkestDungeon"),
  number: z.literal(6),
  name: z.literal("Teleporters"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_BACK.pdf"),
    page: z.literal(11),
    face: z.literal("back"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:06"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(19),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.enum(["A", "C", "F", "H"]),
      effect: z.literal("teleporters"),
      status: z.literal("confirmed"),
      printedText: z.string(),
      runtimeReady: z.literal(true),
    }),
  ),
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

// 逐面几何已批准；橙星虚拟邻接与英雄穿过压力已接通。
export const approvedTeleporters = tileShape.parse({
  id: "room_tile:darkest:06",
  rawId: "dungeon_tile:p011",
  roomId: "room:darkest:06",
  location: "darkestDungeon",
  number: 6,
  name: "Teleporters",
  source: {
    file: "DD_COREBOX_TILES_BACK.pdf",
    page: 11,
    face: "back",
  },
  geometryVerified: true,
  usable: true,
  effectSource: {
    roomId: "room:darkest:06",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 19,
  },
  specialRegions: (["A", "C", "F", "H"] as const).map((areaId) => ({
    areaId,
    effect: "teleporters",
    status: "confirmed",
    printedText: teleportersEffectLines.join(" "),
    runtimeReady: true,
  })),
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "G",
      defensive: "D",
      ranged: "B",
      support: "E",
    },
    monsters: {
      aggressive: "A",
      defensive: "F",
      ranged: "H",
      support: "C",
    },
    lootAreas: ["C", "F"],
    markers: [
      ["G", "hero_aggressive_start"],
      ["D", "hero_defensive_start"],
      ["B", "hero_ranged_start"],
      ["E", "hero_support_start"],
      ["A", "monster_aggressive_start"],
      ["F", "monster_defensive_start"],
      ["H", "monster_ranged_start"],
      ["C", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [
    ["A", 3, "normal"],
    ["B", 2, "normal"],
    ["C", 3, "normal"],
    ["D", 2, "normal"],
    ["E", 2, "normal"],
    ["F", 3, "normal"],
    ["G", 2, "normal"],
    ["H", 3, "normal"],
  ].map(([id, capacity, elevation]) => ({ id, capacity, elevation })),
  edges: [
    ["A", "D", false],
    ["B", "C", false],
    ["E", "H", false],
    ["F", "G", false],
  ].map(([from, to, cornerOnly]) => ({ from, to, cornerOnly, blocked: false })),
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedTeleporters);
export const teleportersSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
