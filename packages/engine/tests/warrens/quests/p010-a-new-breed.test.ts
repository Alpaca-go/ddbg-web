import { expect, it } from "vitest";
import { CURRENT_WARRENS_LEVEL_TWO_QUESTS } from "../../../../data/src/shared/quests/basic-quests";
import { aNewBreedQuest } from "../../../../data/src/warrens/quests/p010-a-new-breed";
import type { BattleSetup } from "../../../src/shared/battle/battle";
import { fixedDamageResolution } from "../../../src/shared/battle/battle-fixed-damage";
import { applyBattleShuffles } from "../../../src/shared/battle/battle-skill-flow";
import { applyBattleSkillStatuses } from "../../../src/shared/battle/battle-skill-status";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { applyANewBreedConditionImmunity } from "../../../src/warrens/quests/p010-a-new-breed";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { roomEffectFixture } from "../../helpers/room-effects";
import { STATUS_KINDS } from "../../../src/shared/core/status";

const localId = "monster_large:warrens:p001";
const commonId = "monster_medium:p050";
const conditions = STATUS_KINDS.map((kind) =>
  kind === "bleed" || kind === "blight" ? { kind, duration: 2, amount: 1 } : { kind, duration: 2 },
);

function setup() {
  const fixture = roomEffectFixture([
    { id: "C", capacity: 5, adjacent: ["E"], elevation: "normal" },
    { id: "E", capacity: 5, adjacent: ["C", "G"], elevation: "normal" },
    { id: "G", capacity: 5, adjacent: ["E"], elevation: "normal" },
  ]);
  const battle = fixture.battle!;
  const dungeon = createCoreDungeonQuest(
    1,
    "quest:p001",
    "radiant",
    coreParty,
    coreQuestSources,
  ).dungeon!;
  const original: BattleSetup = {
    ...battle,
    monsters: [localId, commonId].map((id) => ({
      ...battle.monsters![0]!,
      id,
      resistances: [],
      immunities: [],
    })),
  };
  const quest = {
    ...dungeon,
    questDistribution: aNewBreedQuest.distribution,
    warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
    explorationSetup: { ...dungeon.explorationSetup!, dungeonLevel: 2 as const },
  };
  expect(applyANewBreedConditionImmunity(dungeon, original)).toBe(original);
  const projected = applyANewBreedConditionImmunity(quest, original);
  const local = {
    ...battle.entities.find(({ id }) => id === "m")!,
    monsterCardId: localId,
    areaId: "E",
  };
  return {
    ...fixture,
    battle: {
      ...battle,
      monsters: projected.monsters!,
      entities: [
        ...battle.entities
          .filter(({ side }) => side === "hero")
          .map((entity) => (entity.id === "h0" ? { ...entity, areaId: "C" } : entity)),
        local,
        {
          ...local,
          id: "common",
          monsterCardId: commonId,
          areaId: "G",
          stance: "support" as const,
        },
      ],
      encounter: { ...battle.encounter!, turn: { type: "awaitingInitiative" as const } },
    },
  };
}

it("任务免疫覆盖全部持续状态，且保留自身效果和通用怪物的结算", () => {
  const { battle } = setup();
  const monsters = battle.entities.filter(({ side }) => side === "monster");
  const result = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "h0",
    monsters.map((monster) => ({
      ...fixedDamageResolution(monster, "conditions"),
      targetStatusEffects: conditions,
    })),
  );
  expect(result.status).toBe("resolved");
  if (result.status !== "resolved") return;
  expect(result.entities.find(({ id }) => id === "m")?.statusStacks).toEqual([]);
  expect(
    result.entities.find(({ id }) => id === "common")?.statusStacks?.map(({ kind }) => kind),
  ).toEqual(STATUS_KINDS);
  const own = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "m",
    [],
    undefined,
    undefined,
    conditions,
  );
  expect(own.status).toBe("resolved");
  if (own.status === "resolved")
    expect(
      own.entities.find(({ id }) => id === "m")?.statusStacks?.map(({ kind }) => kind),
    ).toEqual(STATUS_KINDS);
});

it.each([false, true])("目标 Shuffle 被免疫，怪物自身 Shuffle 仍执行（自身=%s）", (self) => {
  const game = setup();
  const battle = game.battle;
  const result = applyBattleShuffles(
    {
      ...game,
      chainCrowding: true,
      battle: {
        ...battle,
        shuffleIntents: [
          { entityId: "m", relativeToId: "h0", move: { direction: "push", distance: 1 } },
        ],
        shuffleContinuation: {
          type: "heroSkillEmptyAreaResolved",
          actorId: self ? "m" : "h0",
          skillId: "hero_skill:core:h01:p001",
          areaId: "E",
          roll: null,
          message: "Shuffle",
        },
      },
    },
    ["G"],
  );
  expect(result.events).not.toContainEqual(expect.objectContaining({ type: "commandRefused" }));
  expect(result.state.battle?.entities.find(({ id }) => id === "m")?.areaId).toBe(self ? "G" : "E");
});
