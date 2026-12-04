import { z } from "zod";
import { coveDrownedCrewContentSchema } from "./drowned-crew";

const level = z.union([z.literal(2), z.literal(3)]);

export const coveDrownedCrewHigherContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-drowned-crew-higher-v1"),
    combatReady: z.literal(true),
    sources: coveDrownedCrewContentSchema.shape.sources,
    roomId: z.literal("room:cove:12"),
    cards: z
      .array(
        z.strictObject({
          level,
          faces: coveDrownedCrewContentSchema.shape.faces,
          abilities: coveDrownedCrewContentSchema.shape.abilities,
        }),
      )
      .length(2),
    pendingRuleDetails: z.array(z.string()),
    setup: coveDrownedCrewContentSchema.shape.setup,
  })
  .superRefine(({ cards }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (cards.map((c) => c.level).join() !== "2,3") fail("Drowned Crew II/III 等级顺序不符");
    const ii = cards[0]?.faces[0];
    const iii = cards[1]?.faces[0];
    if (ii?.life !== 100 || ii.dodge !== 1) fail("Drowned Crew II Life/Dodge 不符（印刷 p10）");
    if (iii?.life !== 139 || iii.dodge !== 2) fail("Drowned Crew III Life/Dodge 不符（印刷 p11）");
    if (cards[0]?.faces[1].dodge !== 1 || cards[1]?.faces[1].dodge !== 2)
      fail("Anchorman II/III 闪避不符（印刷 p30 / p31）");
    const anchormanIii = cards[1]?.faces[1]?.skills[0];
    if (anchormanIii && anchormanIii.damage !== 7) {
      fail("Anchorman III Heave To! damage 应为 7（印刷核对）");
    }
  });

export type CoveDrownedCrewHigherContent = z.infer<typeof coveDrownedCrewHigherContentSchema>;
