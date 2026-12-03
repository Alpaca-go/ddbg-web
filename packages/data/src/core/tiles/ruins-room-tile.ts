import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";

const stance = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});
export const ruinsRoomTileShape = z.strictObject({
  id: z.string(),
  rawId: z.string(),
  roomId: z.string(),
  location: z.literal("ruins"),
  number: z.int().min(3).max(9),
  name: z.string(),
  source: z.strictObject({
    file: z.string(),
    page: z.int().positive(),
    face: z.enum(["front", "back"]),
  }),
  geometryVerified: z.literal(true),
  usable: z.boolean(),
  deployment: z.strictObject({
    printReview: z.literal("verified"),
    heroes: stance,
    monsters: stance,
    lootAreas: z.array(z.string()),
    markers: z.array(
      z.strictObject({
        areaId: z.string(),
        iconId: iconIdSchema,
        semantic: z.string(),
        status: z.literal("confirmed"),
      }),
    ),
  }),
  specialRegions: z.array(
    z.strictObject({
      areaId: z.string(),
      iconId: iconIdSchema,
      effect: z.enum([
        "healingWaters",
        "stressfulDarkness",
        "beaconOfLight",
        "circleOfPower",
        "spikedPit",
        "lootTheChest",
        "hideAndHeal",
        "ancestorGlory",
        "theInvokers",
        "invokingAbyss",
        "feelingThePresence",
      ]),
      status: z.literal("confirmed"),
      printedText: z.string(),
      runtimeReady: z.boolean(),
    }),
  ),
  areas: z.array(
    z.strictObject({
      id: z.string(),
      capacity: z.int().positive(),
      elevation: z.enum(["high", "normal", "low"]),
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
    z.strictObject({ areaId: z.string(), iconId: iconIdSchema, semantic: z.null() }),
  ),
});
export type ApprovedRuinsRoomTile = z.infer<typeof ruinsRoomTileShape>;
