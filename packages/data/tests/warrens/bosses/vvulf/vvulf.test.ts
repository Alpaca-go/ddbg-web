import { expect, it } from "vitest";
import vvulfI from "../../../../normalized/extension/warrens/vvulf_i.json";
import { warrensVvulfIContentSchema } from "../../../../src/warrens/bosses/vvulf/vvulf";
import { WARRENS_VVULF_STANCE_GROUPS } from "../../../../src/warrens/bosses/swine-prince/skill-stance-groups";

it("Vvulf I 登记 2+4 先攻与 Barrel O'Bombs 注释", () => {
  const content = warrensVvulfIContentSchema.parse(vvulfI);
  expect(content.faces[0].stanceGroups).toEqual(WARRENS_VVULF_STANCE_GROUPS);
  expect(content.setup).toMatchObject({
    monsterInitiativeCards: 2,
    heroInitiativeCards: 4,
    vvulfStance: "aggressive",
  });
  expect(content.abilities.barrelOBombs.miniatureNote).toBe(true);
});
