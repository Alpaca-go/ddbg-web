import { z } from "zod";

const effectWithRuntimeGate = <const K extends string, T extends z.ZodRawShape>(
  kind: K,
  shape: T,
) => z.strictObject({ kind: z.literal(kind), runtimeReady: z.literal(true), ...shape });

export const coveRoomReviewedEffectSchema = z.discriminatedUnion("kind", [
  effectWithRuntimeGate("circleOfProtection", {
    protectionAreaId: z.literal("B"),
  }),
  effectWithRuntimeGate("deepPool", {
    areaIds: z.tuple([z.literal("C"), z.literal("E"), z.literal("I"), z.literal("J")]),
    turnStartStress: z.literal(0).or(z.literal(1)),
  }),
  effectWithRuntimeGate("stash", {
    areaId: z.literal("C"),
    searchWoundsPerDungeonLevel: z.literal(0).or(z.literal(2)),
  }),
  effectWithRuntimeGate("unearth", {
    areaIds: z.tuple([z.literal("A"), z.literal("C")]),
    searchStress: z.literal(0).or(z.literal(1)),
  }),
  effectWithRuntimeGate("twinIdols", {
    runningWaterAreaIds: z.tuple([z.literal("H"), z.literal("I")]),
    heroSpd: z.union([z.literal(-2), z.literal(0)]),
    monsterSpd: z.union([z.literal(1), z.literal(2)]),
    cursedIdolAreaId: z.literal("C"),
    blessedIdolAreaId: z.literal("B"),
    blessedIdolActionCost: z.boolean(),
  }),
  effectWithRuntimeGate("lairsInTunnels", {
    sharpStonesAreaId: z.literal("E"),
    hideoutAreaId: z.literal("C"),
    sharpDamage: z.union([z.literal(3), z.literal("perDungeonLevel")]),
    sharpBleedDuration: z.union([z.literal(1), z.literal(2)]),
    sharpBlightDuration: z.literal(1),
  }),
  effectWithRuntimeGate("oldStorage", {
    areaIds: z.tuple([z.literal("B"), z.literal("D"), z.literal("I"), z.literal("K")]),
    searchStress: z.literal(0).or(z.literal(1)),
  }),
  effectWithRuntimeGate("seaRites", {
    seaWatersAreaIds: z.array(z.string()),
    riteAreaIds: z.tuple([z.literal("D"), z.literal("F")]),
    seaAccPenalty: z.literal(0).or(z.literal(-1)),
    riteHeal: z.union([z.literal(4), z.literal("perDungeonLevel")]),
    ritePush: z.literal(2),
  }),
  effectWithRuntimeGate("echo", {
    areaId: z.literal("D"),
    mirrorStress: z.literal(0).or(z.literal(1)),
  }),
]);

export type CoveRoomReviewedEffect = z.infer<typeof coveRoomReviewedEffectSchema>;

/** 普通房 01–09 已核准效果（印刷 rooms_FRONT p1–p9）。 */
export const coveOrdinaryRoomEffects: Readonly<Record<number, CoveRoomReviewedEffect>> = {
  1: { kind: "circleOfProtection", runtimeReady: true, protectionAreaId: "B" },
  2: {
    kind: "deepPool",
    runtimeReady: true,
    areaIds: ["C", "E", "I", "J"],
    turnStartStress: 0,
  },
  3: { kind: "stash", runtimeReady: true, areaId: "C", searchWoundsPerDungeonLevel: 0 },
  4: {
    kind: "unearth",
    runtimeReady: true,
    areaIds: ["A", "C"],
    searchStress: 0,
  },
  5: {
    kind: "twinIdols",
    runtimeReady: true,
    runningWaterAreaIds: ["H", "I"],
    heroSpd: -2,
    monsterSpd: 1,
    cursedIdolAreaId: "C",
    blessedIdolAreaId: "B",
    blessedIdolActionCost: false,
  },
  6: {
    kind: "lairsInTunnels",
    runtimeReady: true,
    sharpStonesAreaId: "E",
    hideoutAreaId: "C",
    sharpDamage: 3,
    sharpBleedDuration: 1,
    sharpBlightDuration: 1,
  },
  7: {
    kind: "oldStorage",
    runtimeReady: true,
    areaIds: ["B", "D", "I", "K"],
    searchStress: 0,
  },
  8: {
    kind: "seaRites",
    runtimeReady: true,
    seaWatersAreaIds: ["B", "E", "G", "H", "I", "J", "K", "L"],
    riteAreaIds: ["D", "F"],
    seaAccPenalty: 0,
    riteHeal: 4,
    ritePush: 2,
  },
  9: { kind: "echo", runtimeReady: true, areaId: "D", mirrorStress: 0 },
};

/** Stygian 替换卡的核准效果（仅登记与普通房差异；room 1 同效果仍整卡替换）。 */
export const coveStygianReviewedEffects: Readonly<Record<number, CoveRoomReviewedEffect>> = {
  1: { kind: "circleOfProtection", runtimeReady: true, protectionAreaId: "B" },
  2: {
    kind: "deepPool",
    runtimeReady: true,
    areaIds: ["C", "E", "I", "J"],
    turnStartStress: 1,
  },
  3: { kind: "stash", runtimeReady: true, areaId: "C", searchWoundsPerDungeonLevel: 2 },
  4: {
    kind: "unearth",
    runtimeReady: true,
    areaIds: ["A", "C"],
    searchStress: 1,
  },
  5: {
    kind: "twinIdols",
    runtimeReady: true,
    runningWaterAreaIds: ["H", "I"],
    heroSpd: 0,
    monsterSpd: 2,
    cursedIdolAreaId: "C",
    blessedIdolAreaId: "B",
    blessedIdolActionCost: true,
  },
  6: {
    kind: "lairsInTunnels",
    runtimeReady: true,
    sharpStonesAreaId: "E",
    hideoutAreaId: "C",
    sharpDamage: "perDungeonLevel",
    sharpBleedDuration: 2,
    sharpBlightDuration: 1,
  },
  7: {
    kind: "oldStorage",
    runtimeReady: true,
    areaIds: ["B", "D", "I", "K"],
    searchStress: 1,
  },
  8: {
    kind: "seaRites",
    runtimeReady: true,
    seaWatersAreaIds: ["B", "E", "G", "H", "I", "J", "K", "L"],
    riteAreaIds: ["D", "F"],
    seaAccPenalty: -1,
    riteHeal: "perDungeonLevel",
    ritePush: 2,
  },
  9: { kind: "echo", runtimeReady: true, areaId: "D", mirrorStress: 1 },
};

export function coveRoomEffectForNumber(page: number): CoveRoomReviewedEffect | undefined {
  return coveOrdinaryRoomEffects[page];
}
