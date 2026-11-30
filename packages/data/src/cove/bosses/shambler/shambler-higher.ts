import { z } from "zod";
import { coveShamblerCombatFaceSchema, coveShamblerContentSchema } from "./shambler";

const level = z.union([z.literal(2), z.literal(3)]);
const face = coveShamblerCombatFaceSchema.omit({ level: true, rawId: true }).extend({
  level,
  rawId: z.enum([
    "monster_large:cove:p004",
    "monster_large:cove:p005",
    "monster_medium:cove:p025",
    "monster_medium:cove:p027",
  ]),
});

const abilitiesByLevel = {
  2: {
    descriptionCardId: "boss_ability:cove:p002" as const,
    combatCardId: "boss_ability:cove:p005" as const,
    lightDrop: 2 as const,
    hamlet: { name: "Dreamlight" as const, mode: "ignoreLowPrepDayEvents" as const },
    bossRawId: "monster_large:cove:p004" as const,
    tentacleRawId: "monster_medium:cove:p025" as const,
    life: 90,
    dodge: 1,
    tentacleLife: 9,
    tentacleDodge: 3,
  },
  3: {
    descriptionCardId: "boss_ability:cove:p003" as const,
    combatCardId: "boss_ability:cove:p006" as const,
    lightDrop: 3 as const,
    hamlet: {
      name: "Dark Sun" as const,
      mode: "partyPreparationDaysDelta" as const,
      preparationDaysDelta: -1 as const,
      minimumPreparationDays: 1 as const,
    },
    bossRawId: "monster_large:cove:p005" as const,
    tentacleRawId: "monster_medium:cove:p027" as const,
    life: 120,
    dodge: 2,
    tentacleLife: 12,
    tentacleDodge: 4,
  },
} as const;

export const coveShamblerHigherContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-shambler-higher-v1"),
    combatReady: z.literal(true),
    sources: coveShamblerContentSchema.shape.sources,
    roomId: z.literal("room:cove:11"),
    cards: z
      .array(
        z.strictObject({
          level,
          faces: z.tuple([face, face]),
          abilities: z.strictObject({
            descriptionCardId: z.enum(["boss_ability:cove:p002", "boss_ability:cove:p003"]),
            combatCardId: z.enum(["boss_ability:cove:p005", "boss_ability:cove:p006"]),
            actionsPerRound: z.literal(1),
            absoluteDarknessBattleLight: z.literal(0),
            battleStartTentacleCap: z.literal(2),
            threats: z.strictObject({
              dungeon: z.strictObject({
                name: z.literal("Thick Darkness"),
                lightDropOnDungeonEntry: z.union([z.literal(2), z.literal(3)]),
              }),
              hamlet: z.discriminatedUnion("mode", [
                z.strictObject({
                  name: z.literal("Dreamlight"),
                  mode: z.literal("ignoreLowPrepDayEvents"),
                }),
                z.strictObject({
                  name: z.literal("Dark Sun"),
                  mode: z.literal("partyPreparationDaysDelta"),
                  preparationDaysDelta: z.literal(-1),
                  minimumPreparationDays: z.literal(1),
                }),
              ]),
            }),
          }),
        }),
      )
      .length(2),
    altar: coveShamblerContentSchema.shape.altar,
    pendingRuleDetails: z.array(z.string()),
    setup: coveShamblerContentSchema.shape.setup,
  })
  .superRefine(({ cards }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (cards.map((c) => c.level).join() !== "2,3") fail("Shambler II/III 等级顺序不符");
    for (const card of cards) {
      const spec = abilitiesByLevel[card.level];
      const [boss, tentacle] = card.faces;
      if (
        boss.rawId !== spec.bossRawId ||
        tentacle.rawId !== spec.tentacleRawId ||
        boss.life !== spec.life ||
        boss.dodge !== spec.dodge ||
        boss.speed !== 1 ||
        tentacle.life !== spec.tentacleLife ||
        tentacle.dodge !== spec.tentacleDodge ||
        tentacle.speed !== 3 ||
        boss.resistances.join() !== "blight,bleed,debuff" ||
        boss.immunities.join() !== "stun,shuffle" ||
        tentacle.resistances.join() !== "stun" ||
        tentacle.immunities.length
      )
        fail(`Shambler ${card.level} 卡面统计或抗性不符（t66u）`);
      if (
        card.abilities.descriptionCardId !== spec.descriptionCardId ||
        card.abilities.combatCardId !== spec.combatCardId ||
        card.abilities.threats.dungeon.lightDropOnDungeonEntry !== spec.lightDrop
      )
        fail(`Shambler ${card.level} 能力卡引用不符`);
    }
  });

export type CoveShamblerHigherContent = z.infer<typeof coveShamblerHigherContentSchema>;
