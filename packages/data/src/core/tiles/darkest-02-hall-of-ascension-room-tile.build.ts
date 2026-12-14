import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export const hallOfAscensionEffectLines = [
  "{area_marker} : Heroes can spend 2 actions here",
  "and suffer {stress} +3 to instantly upgrade",
  "themselves or one of their Skills.",
] as const;

export function assertHallOfAscensionEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p015");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-3).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 15 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(hallOfAscensionEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Hall of Ascension Room p15来源或效果行漂移");
}

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:02"),
  rawId: z.literal("dungeon_tile:p009"),
  roomId: z.literal("room:darkest:02"),
  location: z.literal("darkestDungeon"),
  number: z.literal(2),
  name: z.literal("Hall of Ascension"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_BACK.pdf"),
    page: z.literal(9),
    face: z.literal("back"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:02"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(15),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.literal("B"),
      effect: z.literal("hallOfAscensionUpgrade"),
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

// 几何、费用、重复使用与新增空槽已接通。
export const approvedHallOfAscension = tileShape.parse({
  id: "room_tile:darkest:02",
  rawId: "dungeon_tile:p009",
  roomId: "room:darkest:02",
  location: "darkestDungeon",
  number: 2,
  name: "Hall of Ascension",
  source: {
    file: "DD_COREBOX_TILES_BACK.pdf",
    page: 9,
    face: "back",
  },
  geometryVerified: true,
  usable: true,
  effectSource: {
    roomId: "room:darkest:02",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 15,
  },
  specialRegions: [
    {
      areaId: "B",
      effect: "hallOfAscensionUpgrade",
      status: "confirmed",
      printedText: hallOfAscensionEffectLines.join(" "),
      runtimeReady: true,
    },
  ],
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "L",
      defensive: "J",
      ranged: "L",
      support: "J",
    },
    monsters: {
      aggressive: "H",
      defensive: "G",
      ranged: "E",
      support: "K",
    },
    lootAreas: ["A", "C", "C"],
    markers: [
      ["L", "hero_aggressive_start"],
      ["J", "hero_defensive_start"],
      ["L", "hero_ranged_start"],
      ["J", "hero_support_start"],
      ["H", "monster_aggressive_start"],
      ["G", "monster_defensive_start"],
      ["E", "monster_ranged_start"],
      ["K", "monster_support_start"],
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
      capacity: 2,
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
      capacity: 2,
      elevation: "high",
    },
    {
      id: "F",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "G",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "H",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "I",
      capacity: 2,
      elevation: "normal",
    },
    {
      id: "J",
      capacity: 3,
      elevation: "normal",
    },
    {
      id: "K",
      capacity: 2,
      elevation: "high",
    },
    {
      id: "L",
      capacity: 3,
      elevation: "normal",
    },
  ],
  edges: [
    {
      from: "A",
      to: "D",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "B",
      to: "E",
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
      to: "G",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "D",
      to: "J",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "E",
      to: "G",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "E",
      to: "H",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "F",
      to: "I",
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
      to: "K",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "H",
      to: "I",
      cornerOnly: false,
      blocked: false,
    },
    {
      from: "H",
      to: "K",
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
      from: "F",
      to: "H",
      cornerOnly: true,
      blocked: false,
    },
    {
      from: "G",
      to: "J",
      cornerOnly: true,
      blocked: false,
    },
    {
      from: "H",
      to: "L",
      cornerOnly: true,
      blocked: false,
    },
  ],
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedHallOfAscension);
export const hallOfAscensionSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
