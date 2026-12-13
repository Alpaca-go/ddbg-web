import { expect, it } from "vitest";
import fleshI from "../../../../normalized/extension/warrens/flesh_i.json";
import fleshHigher from "../../../../normalized/extension/warrens/flesh_higher.json";
import { warrensFleshIContentSchema } from "../../../../src/warrens/bosses/flesh/flesh";
import { warrensFleshHigherContentSchema } from "../../../../src/warrens/bosses/flesh/flesh-higher";
import { buildWarrensFleshHigherContent } from "../../../../src/warrens/bosses/flesh/flesh.build";
import { writeNormalizedWarrensBossCatalog } from "../../../../src/warrens/write";

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensBossCatalog();

it("Flesh I 发布 One Body 四部位，II／III 级目录各自声明抽牌威胁", () => {
  const i = warrensFleshIContentSchema.parse(fleshI);
  const higher = warrensFleshHigherContentSchema.parse(fleshHigher);
  expect(higher).toEqual(buildWarrensFleshHigherContent());
  expect(i.faces.map((f) => f.role)).toEqual(["head", "bone", "heart", "butt"]);
  expect(i.setup.partStances.butt).toBe("support");
  expect(i).toMatchObject({ combatReady: true, runtimeReady: true, pendingReview: [] });
  expect(higher.cards.map((card) => card.abilities.threats.dungeon.drawUntilLargeMonster)).toEqual([
    true,
    true,
  ]);
});
