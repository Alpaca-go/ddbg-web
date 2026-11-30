import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readMonsterAttackView } from "../../../src/shared/core/monster-skill";
import type { MonsterCardView } from "../../../src/shared/core/monster-skill";
import { readMonsterSelfStatuses } from "../../../src/shared/core/monster-self-status";
const cards: MonsterCardView[] = JSON.parse(
  readFileSync(
    new URL("../../../../data/normalized/corebox/monster_medium.json", import.meta.url),
    "utf8",
  ),
).cards;
it("Flesh Wall 按自身护卫结算，卡面的无数值射程图标不参与结算", () => {
  const card = cards.find((c) => c.id === "monster_medium:p069")!;
  const skill = card.skills.find((s) => s.slot === 1)!;
  expect(skill.rules!.effects?.effects).toEqual([
    { type: "status", scope: "self", kind: "guard", duration: 1 },
  ]);
  expect(readMonsterAttackView(card, 1).status).toBe("ready");
  expect(readMonsterSelfStatuses(card, 1)).toEqual({
    status: "ready",
    effects: [{ kind: "guard", duration: 1 }],
  });
  const plan = skill.rules!.effects!;
  expect(
    readMonsterAttackView(
      {
        ...card,
        skills: [{ ...skill, rules: { ...skill.rules, effects: { ...plan, effects: [] } } }],
      },
      1,
    ).status,
  ).toBe("refused");
});
