import { expect, it } from "vitest";
import { MAGGOT_MONSTER_ID } from "../../../../data/src/core/monsters/ordinary-monster-headers";
import { CURRENT_WARRENS_LEVEL_TWO_QUESTS } from "../../../../data/src/shared/quests/basic-quests";
import { carrionInfestationQuest } from "../../../../data/src/warrens/quests/p007-carrion-infestation";
import { spawnMonsters } from "../../../src/shared/core/spawn";
import type { DungeonState } from "../../../src/shared/dungeon/dungeon";
import { endAfterCasualties } from "../../../src/shared/dungeon/encounter";
import { WARRENS_LEVEL_TWO_MONSTER_INSTANCES } from "../../../src/warrens/monsters/monster-pool";
import { prepareCarrionInfestationDeck } from "../../../src/warrens/quests/p007-carrion-infestation";
import { roomEffectFixture } from "../../helpers/room-effects";

it("目标房用 II 级牌堆中的大型实例和两只任务指定的 I 级 Carrion Eater 填满姿态", () => {
  const locations = { aggressive: "A", defensive: "B", ranged: "C", support: "D" };
  const deck = [...WARRENS_LEVEL_TWO_MONSTER_INSTANCES].reverse();
  const result = spawnMonsters(prepareCarrionInfestationDeck(deck)!, locations);
  expect(result.type).toBe("spawned");
  if (result.type !== "spawned") return;
  expect(
    result.monsters.map(({ instanceId, cardId, stance, stanceSlots }) => ({
      instanceId,
      cardId,
      stance,
      stanceSlots,
    })),
  ).toEqual([
    {
      instanceId: "monster-deck:warrens:p016",
      cardId: "monster_large:warrens:p008",
      stance: "aggressive",
      stanceSlots: 2,
    },
    {
      instanceId: "monster-deck:warrens:p013",
      cardId: "monster_medium:warrens:p013",
      stance: "ranged",
      stanceSlots: 1,
    },
    {
      instanceId: "monster-deck:warrens:p014",
      cardId: "monster_medium:warrens:p013",
      stance: "support",
      stanceSlots: 1,
    },
  ]);
  expect(result.remaining).toEqual([deck[0]]);
  expect(result.discarded).toEqual([]);
  expect(prepareCarrionInfestationDeck([deck[0]!])).toBeNull();
});

it("仅在任务目标房只剩活着的 Maggot 时立即获胜", () => {
  const d = {
    warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
    questDistribution: carrionInfestationQuest.distribution,
    position: "A",
    rooms: [{ id: "A", kind: "objective" }],
    monsterPool: { warrensSourceVersion: "level-two-v1" },
    explorationSetup: { dungeonLevel: 2 },
  } as unknown as DungeonState;
  const fixture = roomEffectFixture(
    ["C", "E", "G"].map((id) => ({ id, capacity: 5, adjacent: [], elevation: "normal" })),
  );
  const battle = fixture.battle!;
  const larva = {
    ...battle.entities.find(({ side }) => side === "monster")!,
    monsterCardId: MAGGOT_MONSTER_ID,
  };
  const heroes = battle.entities.filter(({ side }) => side === "hero");
  const carrion = {
    ...larva,
    id: "carrion",
    monsterCardId: carrionInfestationQuest.objectiveMonsters.carrionEaterId,
  };
  const withMonsters = {
    ...fixture,
    dungeon: d,
    battle: { ...battle, entities: [...heroes, larva, carrion] },
  };
  expect(endAfterCasualties({ state: withMonsters, events: [] })).toBeNull();
  const onlyMaggots = {
    ...withMonsters,
    battle: { ...battle, entities: [...heroes, larva, { ...carrion, dead: true }] },
  };
  expect(
    endAfterCasualties({ state: { ...onlyMaggots, dungeon: { ...d, position: "B" } }, events: [] }),
  ).toBeNull();
  const victory = endAfterCasualties({ state: onlyMaggots, events: [] });
  expect(victory?.state.battle?.encounter?.turn).toEqual({ type: "finished", outcome: "victory" });
  expect(victory?.state.battle?.entities).toContainEqual(larva);
});
