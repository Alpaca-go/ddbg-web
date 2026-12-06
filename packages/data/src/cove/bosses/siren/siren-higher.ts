import { z } from "zod";
import { coveSirenContentSchema } from "./siren";

export const coveSirenHigherContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-siren-higher-v1"),
    combatReady: z.literal(true),
    sources: coveSirenContentSchema.shape.sources,
    roomId: z.literal("room:cove:10"),
    cards: z
      .array(
        z.strictObject({
          level: z.union([z.literal(2), z.literal(3)]),
          faces: coveSirenContentSchema.shape.faces,
          abilities: coveSirenContentSchema.shape.abilities,
        }),
      )
      .length(2),
    pendingRuleDetails: z.array(z.string()),
    setup: coveSirenContentSchema.shape.setup,
  })
  .superRefine(({ cards }, ctx) => {
    if (cards.map((c) => c.level).join() !== "2,3") {
      ctx.addIssue({ code: "custom", message: "Siren II/III 等级顺序不符" });
    }
    const ii = cards[0];
    const iii = cards[1];
    if (
      ii?.faces[0].life !== 118 ||
      ii.faces[0].speed !== 2 ||
      ii.faces[0].dodge !== 2 ||
      iii?.faces[0].life !== 158 ||
      iii.faces[0].speed !== 2 ||
      iii.faces[0].dodge !== 3
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Siren II/III Life、Dodge 或 Speed 不符（印刷 FRONT p7/p8）",
      });
    }
  });

export type CoveSirenHigherContent = z.infer<typeof coveSirenHigherContentSchema>;
