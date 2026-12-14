import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import {
  countTileSemanticIcons,
  hasEffectLineIcons,
  renderTileSemanticLine,
} from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export const evilEyeEffectLines = [
  "{area_marker} A Evil Gaze: Heroes ending their turn here",
  "take a Negative Quirk. A Hero can spend",
  "2 actions here to destroy the Eye to gain a",
  "Positive Quirk and all Heroes also gain {stress} -5.",
  "{area_marker} B Staring Eyes: Heroes ending",
  "their turn here suffer {stress} +2.",
] as const;

export function assertEvilEyeEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p020");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-6).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 20 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(evilEyeEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("EvilEye Room p20来源或效果行漂移");
}

export function assertEvilEyeTileLabels(raw: RawFile): void {
  const face = raw.cards.find((c) => c.id === "dungeon_tile:p012")?.faces.front;
  const labels = face?.lines
    .map((l) => renderTileSemanticLine(l.text))
    .filter((l) => l.includes("{area_marker}"))
    .map((l) => l.at(-1));
  if (
    !face ||
    JSON.stringify(labels) !== JSON.stringify(["B", "B", "A", "B", "B"]) ||
    countTileSemanticIcons(face.icons, "area_marker") !== 5
  )
    throw new Error("Evil Eye印刷A/B星标来源漂移");
}

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:07"),
  rawId: z.literal("dungeon_tile:p012"),
  roomId: z.literal("room:darkest:07"),
  location: z.literal("darkestDungeon"),
  number: z.literal(7),
  name: z.literal("Evil Eye"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(12),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:07"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(20),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.enum(["A", "D", "E", "H", "I"]),
      printedLabel: z.enum(["A", "B"]),
      effect: z.enum(["evilGaze", "staringEyes"]),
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

// 区域字母与印刷A/B星标分开记录；特殊效果接通。
export const approvedEvilEye = tileShape.parse({
  id: "room_tile:darkest:07",
  rawId: "dungeon_tile:p012",
  roomId: "room:darkest:07",
  location: "darkestDungeon",
  number: 7,
  name: "Evil Eye",
  source: {
    file: "DD_COREBOX_TILES_FRONT.pdf",
    page: 12,
    face: "front",
  },
  geometryVerified: true,
  usable: true,
  effectSource: {
    roomId: "room:darkest:07",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 20,
  },
  specialRegions: [
    {
      areaId: "E",
      printedLabel: "A",
      effect: "evilGaze",
      status: "confirmed",
      printedText: evilEyeEffectLines.slice(0, 4).join(" "),
      runtimeReady: true,
    },
    ...(["A", "D", "H", "I"] as const).map((areaId) => ({
      areaId,
      printedLabel: "B" as const,
      effect: "staringEyes" as const,
      status: "confirmed" as const,
      printedText: evilEyeEffectLines.slice(4).join(" "),
      runtimeReady: true as const,
    })),
  ],
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "G",
      defensive: "G",
      ranged: "G",
      support: "G",
    },
    monsters: {
      aggressive: "C",
      defensive: "C",
      ranged: "C",
      support: "C",
    },
    lootAreas: ["A", "I"],
    markers: [
      ["G", "hero_aggressive_start"],
      ["G", "hero_defensive_start"],
      ["G", "hero_ranged_start"],
      ["G", "hero_support_start"],
      ["C", "monster_aggressive_start"],
      ["C", "monster_defensive_start"],
      ["C", "monster_ranged_start"],
      ["C", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: [
    ["A", 2, "normal"],
    ["B", 3, "normal"],
    ["C", 4, "normal"],
    ["D", 2, "normal"],
    ["E", 3, "normal"],
    ["F", 3, "normal"],
    ["G", 4, "normal"],
    ["H", 4, "normal"],
    ["I", 2, "normal"],
  ].map(([id, capacity, elevation]) => ({ id, capacity, elevation })),
  edges: [
    ["A", "B", false],
    ["A", "D", false],
    ["B", "C", false],
    ["B", "E", false],
    ["C", "F", false],
    ["D", "E", false],
    ["D", "G", false],
    ["E", "F", false],
    ["E", "H", false],
    ["F", "I", false],
    ["G", "H", false],
    ["H", "I", false],
    ["A", "E", true],
    ["B", "D", true],
    ["B", "F", true],
    ["C", "E", true],
    ["D", "H", true],
    ["E", "G", true],
    ["E", "I", true],
    ["F", "H", true],
  ].map(([from, to, cornerOnly]) => ({ from, to, cornerOnly, blocked: false })),
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedEvilEye);
export const evilEyeSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
