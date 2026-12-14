import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export const templeOfTheChosenEffectLines = [
  "{area_marker} Rite of the Chosen: When",
  "a Monster ends its turn here, all",
  "Monsters {heal} 5 and Heroes {stress} +1 plus an",
  "additional {stress} +1 / Negative Quirk.",
] as const;

export function assertTempleOfTheChosenEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p021");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-4).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 21 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(templeOfTheChosenEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Temple of the Chosen Room p21来源或效果行漂移");
}

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:08"),
  rawId: z.literal("dungeon_tile:p012"),
  roomId: z.literal("room:darkest:08"),
  location: z.literal("darkestDungeon"),
  number: z.literal(8),
  name: z.literal("Temple of the Chosen"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_BACK.pdf"),
    page: z.literal(12),
    face: z.literal("back"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:08"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(21),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.literal("A"),
      effect: z.literal("riteOfTheChosen"),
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

// 本面几何与卡文来源已批准；Rite of the Chosen运行时未接通。
export const approvedTempleOfTheChosen = tileShape.parse({
  id: "room_tile:darkest:08",
  rawId: "dungeon_tile:p012",
  roomId: "room:darkest:08",
  location: "darkestDungeon",
  number: 8,
  name: "Temple of the Chosen",
  source: {
    file: "DD_COREBOX_TILES_BACK.pdf",
    page: 12,
    face: "back",
  },
  geometryVerified: true,
  usable: true,
  effectSource: {
    roomId: "room:darkest:08",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 21,
  },
  specialRegions: [
    {
      areaId: "A",
      effect: "riteOfTheChosen",
      status: "confirmed",
      printedText: templeOfTheChosenEffectLines.join(" "),
      runtimeReady: true,
    },
  ],
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "F",
      defensive: "F",
      ranged: "F",
      support: "F",
    },
    monsters: {
      aggressive: "E",
      defensive: "G",
      ranged: "C",
      support: "A",
    },
    lootAreas: ["E", "E"],
    markers: [
      ["F", "hero_aggressive_start"],
      ["F", "hero_defensive_start"],
      ["F", "hero_ranged_start"],
      ["F", "hero_support_start"],
      ["E", "monster_aggressive_start"],
      ["G", "monster_defensive_start"],
      ["C", "monster_ranged_start"],
      ["A", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [
    ["A", 4, "high"],
    ["B", 4, "normal"],
    ["C", 3, "normal"],
    ["D", 4, "normal"],
    ["E", 3, "normal"],
    ["F", 4, "normal"],
    ["G", 4, "normal"],
    ["H", 3, "normal"],
  ].map(([id, capacity, elevation]) => ({ id, capacity, elevation })),
  edges: [
    ["A", "B", false],
    ["A", "C", false],
    ["A", "D", false],
    ["B", "C", false],
    ["B", "F", false],
    ["C", "D", false],
    ["C", "E", false],
    ["D", "H", false],
    ["E", "G", false],
    ["F", "G", false],
    ["G", "H", false],
    ["B", "E", true],
    ["D", "E", true],
    ["E", "F", true],
    ["E", "H", true],
  ].map(([from, to, cornerOnly]) => ({ from, to, cornerOnly, blocked: false })),
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedTempleOfTheChosen);
export const templeOfTheChosenSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
