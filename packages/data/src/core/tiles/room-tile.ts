import { fanaticRoomSchema } from "./ruins-13-fanatic-room-tile";
import { collectorRoomSchema } from "./ruins-12-collector-room-tile";
import { prophetRoomSchema } from "./ruins-11-prophet-room-tile";
import { necromancerRoomSchema } from "./ruins-10-necromancer-room-tile";
import { ancestorRoomSchema } from "./darkest-12-ancestor-room-tile";
import { mammothCystRoomSchema } from "./darkest-11-mammoth-cyst-room-tile";
import { shufflingHorrorRoomSchema } from "./darkest-10-shuffling-horror-room-tile";
import { templarsRoomSchema } from "./darkest-09-templars-room-tile";
import { templeOfTheChosenSchema } from "./darkest-08-temple-of-the-chosen-room-tile.build";
import { evilEyeSchema } from "./darkest-07-evil-eye-room-tile.build";
import { teleportersSchema } from "./darkest-06-teleporters-room-tile.build";
import { eldritchPowerChamberSchema } from "./darkest-05-eldritch-power-chamber-room-tile.build";
import { toxicChamberSchema } from "./darkest-04-toxic-chamber-room-tile.build";
import { eldritchVaultSchema } from "./darkest-03-eldritch-vault-room-tile.build";
import { hallOfAscensionSchema } from "./darkest-02-hall-of-ascension-room-tile.build";
import { z } from "zod";
import { tortureChamberSchema } from "./ruins-02-torture-chamber-room-tile.build";
import { approvedExtraRuinsTileSchema } from "./approved-ruins-tiles.build";
import { poolOfRebirthSchema } from "./darkest-01-pool-of-rebirth-room-tile.build";
import { ritualChamberSchema } from "./ruins-01-ritual-chamber-room-tile";

export const roomTileGeometrySchema = z.union([
  ritualChamberSchema,
  tortureChamberSchema,
  approvedExtraRuinsTileSchema,
  poolOfRebirthSchema,
  hallOfAscensionSchema,
  eldritchVaultSchema,
  toxicChamberSchema,
  eldritchPowerChamberSchema,
  teleportersSchema,
  evilEyeSchema,
  templeOfTheChosenSchema,
  templarsRoomSchema,
  shufflingHorrorRoomSchema,
  mammothCystRoomSchema,
  ancestorRoomSchema,
  necromancerRoomSchema,
  prophetRoomSchema,
  collectorRoomSchema,
  fanaticRoomSchema,
]);

export const roomTileGeometryFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-room-tile-geometry-v0"),
    category: z.literal("room_tile_geometry"),
    tiles: z.array(roomTileGeometrySchema),
  })
  .superRefine((file, ctx) => {
    if (
      new Set(file.tiles.map((tile) => tile.id)).size !== file.tiles.length ||
      new Set(file.tiles.map((tile) => `${tile.rawId}:${tile.source.face}`)).size !==
        file.tiles.length
    )
      ctx.addIssue({ code: "custom", message: "板块 ID / raw 同面重复" });
  });

export type RoomTileGeometryFile = z.infer<typeof roomTileGeometryFileSchema>;
