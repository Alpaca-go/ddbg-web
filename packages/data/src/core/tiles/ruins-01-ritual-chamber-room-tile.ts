import { z } from "zod";
import { printIcon, printSourceIcon } from "../../shared/print-icons";
import { iconIdSchema } from "../../shared/extract/common";

/** 几何数据不是可用卡池；未命名图标只保留 ID，不补含义或数值（R-048）。 */
export const ritualChamberSchema = z
  .strictObject({
    id: z.literal("room_tile:ruins:01"),
    roomId: z.literal("room:ruins:01"),
    location: z.literal("ruins"),
    number: z.literal(1),
    rawId: z.string().min(1),
    name: z.string().min(1),
    source: z.strictObject({
      file: z.string().min(1),
      page: z.int().positive(),
      face: z.literal("front"),
    }),
    geometryVerified: z.literal(true),
    usable: z.boolean(),
    deployment: z
      .strictObject({
        printReview: z.enum(["pending", "verified"]),
        heroes: z.strictObject({
          aggressive: z.literal("H"),
          ranged: z.literal("H"),
          defensive: z.literal("C"),
          support: z.literal("C"),
        }),
        monsters: z.strictObject({
          aggressive: z.literal("J"),
          defensive: z.literal("D"),
          support: z.literal("D"),
          ranged: z.literal("F"),
        }),
        lootAreas: z.tuple([z.literal("C"), z.literal("H")]),
        markers: z
          .array(
            z.strictObject({
              areaId: z.string().min(1),
              iconId: iconIdSchema,
              semantic: z.enum(["hero_support_start", "monster_support_start", "cornered"]),
              status: z.enum(["provisional", "confirmed"]),
            }),
          )
          .length(4),
      })
      .optional(),
    areas: z
      .array(
        z.strictObject({
          id: z.string().min(1),
          capacity: z.int().nonnegative(),
          elevation: z.enum(["low", "normal", "high"]),
        }),
      )
      .min(1),
    edges: z.array(
      z.strictObject({
        from: z.string().min(1),
        to: z.string().min(1),
        cornerOnly: z.boolean(),
        blocked: z.boolean(),
      }),
    ),
    unresolvedMarkers: z.array(
      z.strictObject({ areaId: z.string().min(1), iconId: iconIdSchema, semantic: z.null() }),
    ),
  })
  .superRefine((tile, ctx) => {
    const ids = new Set(tile.areas.map((area) => area.id));
    const pairs = new Set<string>();
    if (ids.size !== tile.areas.length) ctx.addIssue({ code: "custom", message: "区域 ID 重复" });
    for (const edge of tile.edges) {
      const key = JSON.stringify([edge.from, edge.to].sort());
      if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to || pairs.has(key))
        ctx.addIssue({ code: "custom", message: "边必须引用不同的已知区域，且不能重复" });
      pairs.add(key);
    }
    if (tile.unresolvedMarkers.some((marker) => !ids.has(marker.areaId)))
      ctx.addIssue({ code: "custom", message: "标记引用未知区域" });
    const approved = Boolean(
      tile.deployment?.printReview === "verified" &&
      tile.deployment.markers.every((marker) => marker.status === "confirmed") &&
      tile.unresolvedMarkers.length === 0,
    );
    if (tile.usable !== approved)
      ctx.addIssue({ code: "custom", message: "usable 必须与完整印刷复核 / 标记确认一致" });
    if (tile.deployment?.markers.some((marker) => !ids.has(marker.areaId)))
      ctx.addIssue({ code: "custom", message: "部署标记引用未知区域" });
    const placements = new Set([
      `C:${printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:25")}:hero_support_start`,
      `D:${printIcon("stance_support_monster_slot", 216)}:monster_support_start`,
      `C:${printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3")}:cornered`,
      `H:${printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3")}:cornered`,
    ]);
    if (
      tile.deployment &&
      (new Set(
        tile.deployment.markers.map(
          (marker) => `${marker.areaId}:${marker.iconId}:${marker.semantic}`,
        ),
      ).size !== 4 ||
        tile.deployment.markers.some(
          (marker) => !placements.has(`${marker.areaId}:${marker.iconId}:${marker.semantic}`),
        ))
    )
      ctx.addIssue({ code: "custom", message: "R-055 标记限定放置漂移" });
  });
