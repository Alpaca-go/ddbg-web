import { TEMPLARS_SPIKE_AREAS, TEMPLARS_SPIKES } from "./darkest-09-templars-spikes";
import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import { ROOM_FRONT } from "../rooms/room";

export const templarsRoomEffectLines = [
  "{area_marker} Spikes: Heroes {shuffle} or ending their",
  `move here take {damage} ${TEMPLARS_SPIKES.damage} and Bleed ${TEMPLARS_SPIKES.bleed.amount} {bleed} ${TEMPLARS_SPIKES.bleed.duration}t.`,
] as const;

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:09"),
  rawId: z.literal("dungeon_tile:p013"),
  roomId: z.literal("room:darkest:09"),
  location: z.literal("darkestDungeon"),
  number: z.literal(9),
  name: z.literal("Templars Room"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(13),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(false),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:09"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(22),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.enum(TEMPLARS_SPIKE_AREAS.map(({ areaId }) => areaId)),
      effect: z.literal("spikes"),
      status: z.literal("confirmed"),
      printedText: z.string(),
      printedRange: z.string(),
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

// 几何及卡文来源获批；尖刺运行时。
export const approvedTemplarsRoom = tileShape.parse({
  id: "room_tile:darkest:09",
  rawId: "dungeon_tile:p013",
  roomId: "room:darkest:09",
  location: "darkestDungeon",
  number: 9,
  name: "Templars Room",
  source: {
    file: "DD_COREBOX_TILES_FRONT.pdf",
    page: 13,
    face: "front",
  },
  geometryVerified: true,
  usable: false,
  effectSource: {
    roomId: "room:darkest:09",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 22,
  },
  specialRegions: TEMPLARS_SPIKE_AREAS.map(({ areaId, min, max }) => ({
    areaId,
    effect: "spikes",
    status: "confirmed",
    printedText: templarsRoomEffectLines.join(" "),
    printedRange: `${min}-${max}`,
    runtimeReady: true,
  })),
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "I",
      defensive: "F",
      ranged: "G",
      support: "F",
    },
    monsters: {
      aggressive: "M",
      defensive: "M",
      ranged: "C",
      support: "C",
    },
    lootAreas: [],
    markers: [
      ["I", "hero_aggressive_start"],
      ["F", "hero_defensive_start"],
      ["G", "hero_ranged_start"],
      ["F", "hero_support_start"],
      ["M", "monster_aggressive_start"],
      ["M", "monster_defensive_start"],
      ["C", "monster_ranged_start"],
      ["C", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [
    {
      id: "A",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "B",
      capacity: 1,
      elevation: "normal",
    },
    {
      id: "C",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "D",
      capacity: 4,
      elevation: "normal",
    },
    {
      id: "E",
      capacity: 1,
      elevation: "normal",
    },
    {
      id: "F",
      capacity: 4,
      elevation: "normal",
    },
    {
      id: "G",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "H",
      capacity: 1,
      elevation: "normal",
    },
    {
      id: "I",
      capacity: 3,
      elevation: "normal",
    },
    {
      id: "J",
      capacity: 4,
      elevation: "normal",
    },
    {
      id: "K",
      capacity: 1,
      elevation: "normal",
    },
    {
      id: "L",
      capacity: 4,
      elevation: "normal",
    },
    {
      id: "M",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "N",
      capacity: 1,
      elevation: "normal",
    },
  ],
  edges: [
    {
      from: "A",
      to: "B",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "A",
      to: "C",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "A",
      to: "F",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "B",
      to: "C",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "B",
      to: "F",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "C",
      to: "D",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "C",
      to: "F",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "D",
      to: "E",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "D",
      to: "G",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "D",
      to: "I",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "E",
      to: "I",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "F",
      to: "G",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "F",
      to: "H",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "F",
      to: "J",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "G",
      to: "H",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "G",
      to: "I",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "H",
      to: "L",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "I",
      to: "L",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "J",
      to: "K",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "L",
      to: "M",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "L",
      to: "N",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "M",
      to: "N",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "C",
      to: "G",
      cornerOnly: true,
      blocked: false,
    },
    {
      from: "D",
      to: "F",
      cornerOnly: true,
      blocked: false,
    },
    {
      from: "E",
      to: "G",
      cornerOnly: true,
      blocked: false,
    },
    {
      from: "F",
      to: "L",
      cornerOnly: true,
      blocked: false,
    },
  ],
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedTemplarsRoom);
export const templarsRoomSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
