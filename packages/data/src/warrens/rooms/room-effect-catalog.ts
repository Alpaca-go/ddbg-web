import { z } from "zod";

const effectWithRuntimeGate = <const K extends string, T extends z.ZodRawShape>(
  kind: K,
  shape: T,
) => z.strictObject({ kind: z.literal(kind), runtimeReady: z.literal(true), ...shape });

export const warrensRoomReviewedEffectSchema = z.discriminatedUnion("kind", [
  effectWithRuntimeGate("infectiousMucus", {
    areaIds: z.tuple([z.literal("A"), z.literal("B"), z.literal("D")]),
  }),
  effectWithRuntimeGate("toxicSewage", {
    areaIds: z.tuple([z.literal("E"), z.literal("F"), z.literal("G"), z.literal("J")]),
    blightStacks: z.literal(2),
    blightDuration: z.literal(2),
  }),
  effectWithRuntimeGate("trashSearch", {
    areaId: z.literal("C"),
    actions: z.literal(1),
    provisions: z.literal(6),
  }),
  effectWithRuntimeGate("experimentDeposit", {
    areaId: z.literal("G"),
  }),
  effectWithRuntimeGate("putridSewerage", {
    sewerageAreaIds: z.tuple([z.literal("B"), z.literal("D")]),
    shiniesAreaId: z.literal("B"),
    enterDamage: z.literal(3),
    enterBlightStacks: z.literal(1),
    actions: z.literal(1),
    provisionCost: z.literal(2),
    rewardBlightStacks: z.literal(2),
    rewardBlightDuration: z.literal(2),
    fallbackGold: z.literal(20),
    enterBlightDuration: z.literal(3),
  }),
  effectWithRuntimeGate("infectedWeaponry", {
    areaIds: z.tuple([z.literal("D"), z.literal("F"), z.literal("G"), z.literal("I")]),
    bonusDamage: z.literal(3),
    bleedStacks: z.literal(2),
    bleedDuration: z.literal(2),
  }),
  effectWithRuntimeGate("rottenFoodStore", {
    areaIds: z.tuple([z.literal("A"), z.literal("C"), z.literal("D"), z.literal("I")]),
    buffDuration: z.literal(2),
  }),
  effectWithRuntimeGate("blightedWater", {
    areaId: z.literal("D"),
    blightStacks: z.literal(4),
    blightDuration: z.literal(1),
  }),
  effectWithRuntimeGate("foulThrone", {
    corruptingAuraAreaId: z.literal("F"),
    heroBuffDuration: z.literal(3),
    monsterDebuffDuration: z.literal(2),
    monsterAuraBuffDuration: z.literal(2),
  }),
]);

export type WarrensRoomReviewedEffect = z.infer<typeof warrensRoomReviewedEffectSchema>;

/** 普通房 01–09 已接线效果。 */
export const warrensOrdinaryRoomEffects: Readonly<Record<number, WarrensRoomReviewedEffect>> = {
  1: { kind: "infectiousMucus", runtimeReady: true, areaIds: ["A", "B", "D"] },
  2: {
    kind: "toxicSewage",
    runtimeReady: true,
    areaIds: ["E", "F", "G", "J"],
    blightStacks: 2,
    blightDuration: 2,
  },
  3: { kind: "trashSearch", runtimeReady: true, areaId: "C", actions: 1, provisions: 6 },
  4: { kind: "experimentDeposit", runtimeReady: true, areaId: "G" },
  5: {
    kind: "putridSewerage",
    runtimeReady: true,
    sewerageAreaIds: ["B", "D"],
    shiniesAreaId: "B",
    enterDamage: 3,
    enterBlightStacks: 1,
    actions: 1,
    provisionCost: 2,
    rewardBlightStacks: 2,
    rewardBlightDuration: 2,
    fallbackGold: 20,
    enterBlightDuration: 3,
  },
  6: {
    kind: "infectedWeaponry",
    runtimeReady: true,
    areaIds: ["D", "F", "G", "I"],
    bonusDamage: 3,
    bleedStacks: 2,
    bleedDuration: 2,
  },
  7: {
    kind: "rottenFoodStore",
    runtimeReady: true,
    areaIds: ["A", "C", "D", "I"],
    buffDuration: 2,
  },
  8: {
    kind: "blightedWater",
    runtimeReady: true,
    areaId: "D",
    blightStacks: 4,
    blightDuration: 1,
  },
  9: {
    kind: "foulThrone",
    runtimeReady: true,
    corruptingAuraAreaId: "F",
    heroBuffDuration: 3,
    monsterDebuffDuration: 2,
    monsterAuraBuffDuration: 2,
  },
};

export function warrensOrdinaryRoomEffect(page: number): WarrensRoomReviewedEffect | undefined {
  return warrensOrdinaryRoomEffects[page];
}
