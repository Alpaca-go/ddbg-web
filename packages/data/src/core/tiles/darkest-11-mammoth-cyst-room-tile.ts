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
  id: z.literal("room_tile:darkest:11"),
  rawId: z.literal("dungeon_tile:p014"),
  roomId: z.literal("room:darkest:11"),
  location: z.literal("darkestDungeon"),
  number: z.literal(11),
  name: z.literal("Mammoth Cyst Room"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(14),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(false),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:11"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(24),
  }),
  specialRegions: z.array(z.never()),
  printedMarkers: z.array(
    z.strictObject({
      areaId: z.string(),
      color: z.literal("purple"),
      printedRange: z.string(),
      status: z.literal("confirmed"),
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

// 批准图面，紫星只记录颜色和印刷编号，不推定运行时效果。
export const MAMMOTH_TELEPORT_AREAS = [
  ["A", 1, 2],
  ["C", 3, 4],
  ["B", 5, 6],
  ["G", 7, 8],
  ["I", 9, 10],
] as const;

export const approvedMammothCystRoom = tileShape.parse({
  id: "room_tile:darkest:11",
  rawId: "dungeon_tile:p014",
  roomId: "room:darkest:11",
  location: "darkestDungeon",
  number: 11,
  name: "Mammoth Cyst Room",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 14, face: "front" },
  geometryVerified: true,
  usable: false,
  effectSource: { roomId: "room:darkest:11", file: ROOM_FRONT, page: 24 },
  specialRegions: [],
  printedMarkers: MAMMOTH_TELEPORT_AREAS.map(([areaId, first, last]) => ({
    areaId,
    color: "purple",
    printedRange: `${first}-${last}`,
    status: "confirmed",
  })),
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "K", defensive: "K", ranged: "K", support: "K" },
    monsters: { aggressive: "H", defensive: "H", ranged: "E", support: "E" },
    lootAreas: [],
    markers: [
      ["K", "hero_aggressive_start"],
      ["K", "hero_defensive_start"],
      ["K", "hero_ranged_start"],
      ["K", "hero_support_start"],
      ["H", "monster_aggressive_start"],
      ["H", "monster_defensive_start"],
      ["E", "monster_ranged_start"],
      ["E", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [2, 3, 2, 3, 4, 3, 2, 5, 2, 2, 4, 2].map((capacity, i) => ({
    id: String.fromCharCode(65 + i),
    capacity,
    elevation: "normal",
  })),
  edges: "A-D B-E C-F D-E D-G E-F E-H F-I G-J H-K I-L J-K K-L"
    .split(" ")
    .map((pair) => ({ from: pair[0], to: pair[2], cornerOnly: false, blocked: false })),
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedMammothCystRoom);
export const mammothCystRoomSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或印刷标记漂移" });
});
