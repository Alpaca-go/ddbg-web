import { expect, it } from "vitest";
import vvulfI from "../../../../normalized/extension/warrens/vvulf_i.json";
import vvulfHigher from "../../../../normalized/extension/warrens/vvulf_higher.json";
import { warrensVvulfIContentSchema } from "../../../../src/warrens/bosses/vvulf/vvulf";
import { warrensVvulfHigherContentSchema } from "../../../../src/warrens/bosses/vvulf/vvulf-higher";
import { buildWarrensVvulfHigherContent } from "../../../../src/warrens/bosses/vvulf/vvulf.build";
import { WARRENS_VVULF_STANCE_GROUPS } from "../../../../src/warrens/bosses/swine-prince/skill-stance-groups";

it("Vvulf I 登记 2+4 先攻与 Barrel O'Bombs 注释，II/III 与构建器一致", () => {
  const content = warrensVvulfIContentSchema.parse(vvulfI);
  expect(warrensVvulfHigherContentSchema.parse(vvulfHigher)).toEqual(
    buildWarrensVvulfHigherContent(),
  );
  expect(content.faces[0].stanceGroups).toEqual(WARRENS_VVULF_STANCE_GROUPS);
  expect(content.setup).toMatchObject({
    monsterInitiativeCards: 2,
    heroInitiativeCards: 4,
    vvulfStance: "aggressive",
  });
  expect(content.abilities.barrelOBombs.miniatureNote).toBe(true);
});
