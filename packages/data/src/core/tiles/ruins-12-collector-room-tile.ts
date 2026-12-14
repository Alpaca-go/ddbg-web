import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import { ROOM_FRONT } from "../rooms/room";

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:ruins:12"),
  rawId: z.literal("dungeon_tile:p007"),
  roomId: z.literal("room:ruins:12"),
  location: z.literal("ruins"),
  number: z.literal(12),
  name: z.literal("Collector Room"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_BACK.pdf"),
    page: z.literal(7),
    face: z.literal("back"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(false),
  effectSource: z.strictObject({
    roomId: z.literal("room:ruins:12"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(12),
  }),
  specialRegions: z.array(z.never()),
  printedLoot: z.strictObject({
    areaId: z.literal("F"),
    count: z.literal(3),
    printedOverlay: z.literal("!"),
    runtimeReady: z.literal(true),
  }),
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

// 图面；F区三宝箱交互。Boss准入与 room usable 仍单独核实。
export const approvedCollectorRoom = tileShape.parse({
  id: "room_tile:ruins:12",
  rawId: "dungeon_tile:p007",
  roomId: "room:ruins:12",
  location: "ruins",
  number: 12,
  name: "Collector Room",
  source: { file: "DD_COREBOX_TILES_BACK.pdf", page: 7, face: "back" },
  geometryVerified: true,
  usable: false,
  effectSource: { roomId: "room:ruins:12", file: ROOM_FRONT, page: 12 },
  specialRegions: [],
  printedLoot: {
    areaId: "F",
    count: 3,
    printedOverlay: "!",
    runtimeReady: true,
  },
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "H", defensive: "B", ranged: "B", support: "H" },
    monsters: { aggressive: "C", defensive: "G", ranged: "E", support: "A" },
    lootAreas: ["F", "F", "F"],
    markers: [
      ["H", "hero_aggressive_start"],
      ["B", "hero_defensive_start"],
      ["B", "hero_ranged_start"],
      ["H", "hero_support_start"],
      ["C", "monster_aggressive_start"],
      ["G", "monster_defensive_start"],
      ["E", "monster_ranged_start"],
      ["A", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [2, 3, 3, 2, 2, 2, 2, 3].map((capacity, i) => ({
    id: String.fromCharCode(65 + i),
    capacity,
    elevation: "normal",
  })),
  edges: [
    ..."A-C B-D C-D C-E C-G E-F G-H"
      .split(" ")
      .map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: false, blocked: false })),
    ..."B-C C-F C-H"
      .split(" ")
      .map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: true, blocked: false })),
  ],
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedCollectorRoom);
export const collectorRoomSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或来源漂移" });
});
