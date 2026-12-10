import { expect, it } from "vitest";
import { readMonsterAttackView } from "../../../../src/shared/core/monster-skill";
import { buildSwinePrinceIICombatCatalog } from "../../../../src/warrens/bosses/swine-prince/swine-prince-i-catalog";
import { resolveSwinePrinceEnragedDestruction } from "../../../../src/warrens/bosses/swine-prince/swine-prince-i-enraged-destruction";
import { roomEffectFixture } from "../../../helpers/room-effects";

it("Swine Prince II 与 Wilbur II 使用各自的印刷属性和五个可执行攻击", () => {
  const [prince, wilbur] = buildSwinePrinceIICombatCatalog();
  expect(prince).toMatchObject({
    id: "monster_large:warrens:p006",
    life: 121,
    speed: 1,
    dodge: 1,
    stanceGroups: [
      {
        rollTable: [
          { min: 1, max: 4, skill: 1 },
          { min: 5, max: 8, skill: 2 },
          { min: 9, max: 10, skill: 3 },
        ],
      },
    ],
  });
  expect(wilbur).toMatchObject({
    id: "monster_medium:warrens:p021",
    life: 18,
    speed: 4,
    dodge: 3,
    stanceGroups: [
      {
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  });
  expect(prince!.skills.map(({ slot }) => readMonsterAttackView(prince!, slot).status)).toEqual([
    "ready",
    "ready",
    "ready",
  ]);
  expect(wilbur!.skills.map(({ slot }) => readMonsterAttackView(wilbur!, slot).status)).toEqual([
    "ready",
    "ready",
  ]);
  expect(prince!.skills[0]?.rules?.warrensAttack).toMatchObject({
    damage: 9,
    effects: [{ type: "damageBonus", condition: "marked", amount: 9 }],
  });
  expect(wilbur!.skills[1]?.rules?.warrensAttack).toMatchObject({
    effects: [
      { type: "shuffle", scope: "self", direction: "push", distance: 1 },
      { type: "status", kind: "mark", duration: 1 },
    ],
  });
});

it("II 级 Enraged Destruction 命中四名英雄，固定 12 并沿用反击和防护", () => {
  const fixture = roomEffectFixture(
    ["C", "E", "G"].map((id) => ({ id, capacity: 5, adjacent: [], elevation: "normal" })),
  );
  const battle = fixture.battle!;
  const prince = {
    ...battle.entities.find(({ side }) => side === "monster")!,
    monsterCardId: "monster_large:warrens:p006",
    life: 121,
  };
  const entities = battle.entities.map((entity) =>
    entity.side === "monster"
      ? prince
      : {
          ...entity,
          life: 40,
          wounds: 0,
          ...(entity.id === "h0" ? { riposte: true, protection: true } : {}),
        },
  );
  const resolved = resolveSwinePrinceEnragedDestruction(
    { ...fixture, battle: { ...battle, entities } },
    prince,
  );
  expect(resolved.events).not.toContainEqual(expect.objectContaining({ type: "commandRefused" }));
  expect(resolved.state.battle?.rngCursor).toBe(battle.rngCursor);
  expect(
    resolved.state.battle?.entities
      .filter(({ side }) => side === "hero")
      .map(({ wounds }) => wounds),
  ).toEqual([6, 12, 12, 12]);
  expect(resolved.state.battle?.entities.find(({ id }) => id === prince.id)?.wounds).toBe(6);
});
