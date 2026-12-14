import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";
import type { RawFile } from "../../shared/extract/raw";
import { hasEffectLineIcons, renderTileSemanticLine } from "../../shared/tiles/tile-semantic-text";
import { ROOM_FRONT } from "../rooms/room";

export const eldritchVaultEffectLines = [
  "{area_marker} : A Hero can spend 2 actions",
  "here and draw one Level 3 Trinket",
  "per Hero in play. Equipping one of",
  "those Trinkets causes {stress} +2.",
] as const;

export function assertEldritchVaultEffectSource(rooms: RawFile): void {
  const cards = rooms.cards.filter((c) => c.id === "room:p016");
  const card = cards[0];
  const effectRawLines = card?.faces.front.lines.slice(-4).map((l) => l.text) ?? [];
  if (
    rooms.category !== "room" ||
    cards.length !== 1 ||
    card?.source_set !== "base" ||
    card.faces.front.file !== ROOM_FRONT ||
    card.faces.front.page !== 16 ||
    JSON.stringify(effectRawLines.map(renderTileSemanticLine)) !==
      JSON.stringify(eldritchVaultEffectLines) ||
    !hasEffectLineIcons(card.faces.front.icons, effectRawLines)
  )
    throw new Error("Eldritch Vault Room p16来源或效果行漂移");
}

const placements = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
const tileShape = z.strictObject({
  id: z.literal("room_tile:darkest:03"),
  rawId: z.literal("dungeon_tile:p010"),
  roomId: z.literal("room:darkest:03"),
  location: z.literal("darkestDungeon"),
  number: z.literal(3),
  name: z.literal("Eldritch Vault"),
  source: z.strictObject({
    file: z.literal("DD_COREBOX_TILES_FRONT.pdf"),
    page: z.literal(10),
    face: z.literal("front"),
  }),
  geometryVerified: z.literal(true),
  usable: z.literal(true),
  effectSource: z.strictObject({
    roomId: z.literal("room:darkest:03"),
    file: z.literal(ROOM_FRONT),
    page: z.literal(16),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.literal("E"),
      effect: z.literal("eldritchVaultTrinkets"),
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

// 几何与 Eldritch Vault 饰品交互均已接通，可参战。
export const approvedEldritchVault = tileShape.parse({
  id: "room_tile:darkest:03",
  rawId: "dungeon_tile:p010",
  roomId: "room:darkest:03",
  location: "darkestDungeon",
  number: 3,
  name: "Eldritch Vault",
  source: {
    file: "DD_COREBOX_TILES_FRONT.pdf",
    page: 10,
    face: "front",
  },
  geometryVerified: true,
  usable: true,
  effectSource: {
    roomId: "room:darkest:03",
    file: "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_rooms_FRONT.pdf",
    page: 16,
  },
  specialRegions: [
    {
      areaId: "E",
      effect: "eldritchVaultTrinkets",
      status: "confirmed",
      printedText: eldritchVaultEffectLines.join(" "),
      runtimeReady: true,
    },
  ],
  deployment: {
    printReview: "verified",
    heroes: {
      aggressive: "C",
      defensive: "F",
      ranged: "I",
      support: "A",
    },
    monsters: {
      aggressive: "H",
      defensive: "B",
      ranged: "D",
      support: "G",
    },
    lootAreas: [],
    markers: [
      ["C", "hero_aggressive_start"],
      ["F", "hero_defensive_start"],
      ["I", "hero_ranged_start"],
      ["A", "hero_support_start"],
      ["H", "monster_aggressive_start"],
      ["B", "monster_defensive_start"],
      ["D", "monster_ranged_start"],
      ["G", "monster_support_start"],
    ].map(([areaId, semantic]) => ({ areaId, semantic, status: "confirmed" })),
  },
  areas: "ABCDEFGHI".split("").map((id) => ({
    id,
    capacity: "ACFI".includes(id) ? 4 : 2,
    elevation: "BDEGH".includes(id) ? "high" : "normal",
  })),
  edges: ["A-B", "B-E", "C-D", "D-E", "E-G", "E-H", "F-G", "H-I"].map((pair) => ({
    from: pair[0],
    to: pair[2],
    cornerOnly: false,
    blocked: false,
  })),
  unresolvedMarkers: [],
});
const approvedProjection = JSON.stringify(approvedEldritchVault);
export const eldritchVaultSchema = tileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedProjection)
    ctx.addIssue({ code: "custom", message: "已核准几何、部署或效果来源漂移" });
});
