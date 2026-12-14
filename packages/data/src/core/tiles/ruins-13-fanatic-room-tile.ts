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
  id: z.literal("room_tile:ruins:13"),
  rawId: z.literal("dungeon_tile:p007"),
  roomId: z.literal("room:ruins:13"),
  location: z.literal("ruins"),
  number: z.literal(13),
  name: z.literal("Fanatic Room"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(7),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(false),
  effectSource: z.strictObject({
    roomId: z.literal("room:ruins:13"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(13),
  }),
  specialRegions: z.array(z.never()),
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

// 仅批准图面，Boss运行时准入仍单独核实。
export const approvedFanaticRoom = tileShape.parse({
  id: "room_tile:ruins:13",
  rawId: "dungeon_tile:p007",
  roomId: "room:ruins:13",
  location: "ruins",
  number: 13,
  name: "Fanatic Room",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 7, face: "front" },
  geometryVerified: true,
  usable: false,
  effectSource: { roomId: "room:ruins:13", file: ROOM_FRONT, page: 13 },
  specialRegions: [],
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "H", defensive: "A", ranged: "H", support: "C" },
    monsters: { aggressive: "B", defensive: "B", ranged: "E", support: "E" },
    lootAreas: [],
    markers: [
      ["H", "hero_aggressive_start"],
      ["A", "hero_defensive_start"],
      ["H", "hero_ranged_start"],
      ["C", "hero_support_start"],
      ["B", "monster_aggressive_start"],
      ["B", "monster_defensive_start"],
      ["E", "monster_ranged_start"],
      ["E", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [3, 3, 3, 4, 3, 4, 3, 3, 3].map((capacity, i) => ({
    id: String.fromCharCode(65 + i),
    capacity,
    elevation: i === 1 ? "high" : "normal",
  })),
  edges: [
    ..."A-B A-D B-C B-E C-F D-E D-G E-F E-H F-I G-H H-I"
      .split(" ")
      .map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: false, blocked: false })),
    ..."B-D B-F D-H E-G E-I F-H"
      .split(" ")
      .map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: true, blocked: false })),
  ],
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedFanaticRoom);
export const fanaticRoomSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或来源漂移" });
});
