import { expect, it } from "vitest";
import { readMonsterAttackView } from "../../../../src/shared/core/monster-skill";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { endAfterCasualties, nextBattleRoll } from "../../../../src/shared/dungeon/encounter";
import { closeBattleLoot } from "../../../../src/shared/trinkets/loot";
import {
  applyCoveBossCommand as apply,
  createCoveBossObjective,
} from "../../../helpers/cove-boss-encounter";

const cases = [
  [1, "boss_ability:cove:p001", "monster_large:cove:p003", "monster_medium:cove:p023"],
  [2, "boss_ability:cove:p002", "monster_large:cove:p004", "monster_medium:cove:p025"],
  [3, "boss_ability:cove:p003", "monster_large:cove:p005", "monster_medium:cove:p027"],
] as const;

it.each(cases)(
  "Shambler %i 正式目标房、开战触手、胜利与全灭交接",
  (level, description, bossId, tentacleId) => {
    const before = createCoveBossObjective("shambler", level, description);
    expect(applyCommand(before, { type: "deployShambler" }).state).toBe(before);
    const entered = apply(before, { type: "prepareDungeonBattle" });
    expect(entered.dungeon!.roomCards!.active?.cardId).toBe("room:cove:11");
    expect(entered.dungeon!.roomCards!.deck).toEqual(before.dungeon.roomCards!.deck);

    const deployed = apply(entered, { type: "deployShambler" });
    expect(deployed.dungeon!.roomCards!.active?.tileId).toBe("room_tile:cove:11");
    expect(deployed.battle!.monsters?.map((card) => card.id)).toEqual([bossId, tentacleId]);
    expect(deployed.battle!.entities.find((entity) => entity.side === "monster")).toMatchObject({
      monsterCardId: bossId,
      stance: "aggressive",
      areaId: "G",
      stanceSlots: 2,
    });

    for (const card of deployed.battle!.monsters!) {
      for (const skill of card.skills) {
        expect(readMonsterAttackView(card, skill.slot)).toMatchObject({ status: "ready" });
      }
    }

    const started = apply(deployed, { type: "startBattle" });
    const battle = started.battle!;
    expect(started.dungeon!.bossCombatThreatCeased).toBe(before.dungeon.activeBossThreatScriptId);
    expect(battle.light).toBe(0);
    expect(
      battle.entities
        .filter((entity) => entity.monsterCardId === tentacleId)
        .map(({ stance, areaId }) => [stance, areaId]),
    ).toEqual([
      ["ranged", "F"],
      ["support", "D"],
    ]);
    expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(3);
    expect(battle.encounter!.deck.filter((side) => side === "hero")).toHaveLength(4);

    for (const defeated of ["monster", "hero"] as const) {
      const ended = endAfterCasualties({
        state: {
          ...started,
          battle: {
            ...battle,
            loot: closeBattleLoot(battle.loot!)!,
            entities: battle.entities.map((entity) =>
              entity.side === defeated ? { ...entity, dead: true } : entity,
            ),
          },
        },
        events: [],
      })!;
      const finished = apply(ended.state, { type: "finishDungeonBattle" });
      expect(finished.dungeon!.monsterPool).toEqual(before.dungeon.monsterPool);
      if (defeated === "hero") {
        expect(finished.dungeon!.campaignFailure).toBe("bossQuestHeroesDefeated");
        expect(finished.dungeon!.activeBossThreatScriptId).toBe(
          before.dungeon.activeBossThreatScriptId,
        );
      } else {
        expect(finished.battle).toBeUndefined();
        expect(finished.dungeon!.bossQuestVictory).toBe(true);
        expect(finished.dungeon!.activeBossThreatScriptId).toBeUndefined();
        expect(finished.dungeon!.defeatedCoveBossIdentities).toEqual(["shambler"]);
        expect(finished.dungeon!.roomCards!.active).toBeNull();
        if (level === 1) {
          const leaving = applyCommand(finished, { type: "leaveDungeon" });
          let returned = apply(leaving.state, {
            type: "resolveChoice",
            choiceId: leaving.pendingChoice!.id,
            optionId: "agree",
          });
          for (const type of [
            "summarizeDungeonQuest",
            "beginReturnToHamlet",
            "finishReturnToHamlet",
          ] as const)
            returned = apply(returned, { type });
          expect(returned.dungeon!.phase).toBe("inHamlet");
          expect(returned.dungeon!.defeatedCoveBossIdentities).toEqual(["shambler"]);
          expect(returned.dungeon!.activeBossThreatScriptId).toBeUndefined();
        }
        expect(
          finished.dungeon!.rooms.find((room) => room.id === before.dungeon.position)?.cleared,
        ).toBe(true);
      }
    }
  },
);

it("Shambler 的多目标位移结算后补召触手，并在本轮洗入先攻", () => {
  const started = apply(
    apply(
      apply(createCoveBossObjective("shambler", 1, cases[0][1]), { type: "prepareDungeonBattle" }),
      {
        type: "deployShambler",
      },
    ),
    { type: "startBattle" },
  );
  const battle = started.battle!;
  const actorId = "boss:shambler:1";
  const rngCursor = Array.from({ length: 100 }, (_, i) => battle.rngCursor + i).find(
    (i) => nextBattleRoll(started.seed, i) <= 4 && nextBattleRoll(started.seed, i + 1) <= 4,
  )!;
  const setup: GameState = {
    ...started,
    chainCrowding: true,
    battle: {
      ...battle,
      rngCursor,
      entities: battle.entities.map((entity) => {
        if (entity.side === "hero" && ["defensive", "ranged"].includes(entity.stance!))
          return { ...entity, areaId: "F" };
        if (entity.monsterCardId === cases[0][3] && entity.stance === "ranged")
          return { ...entity, dead: true };
        return entity;
      }),
      encounter: {
        ...battle.encounter!,
        deck: ["hero"],
        turn: { type: "monster", actorId },
      },
    },
  };
  const prepared = apply(setup, { type: "prepareMonsterAction", actorId });
  expect(prepared.battle!.monsterAction?.skillSlot).toBe(1);
  const attacked = apply(prepared, {
    type: "playMonsterSkill",
    actorId,
    skillSlot: 1,
    targetId: prepared.battle!.monsterAction!.targetId,
  });
  expect(attacked.battle!.shuffleIntents).toHaveLength(1);
  const resolved = applyCommand(attacked, { type: "resolveShuffles" });
  expect(resolved.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  const finished = resolved.state.battle!;
  expect(
    finished.entities
      .filter((entity) => !entity.dead && entity.monsterCardId === cases[0][3])
      .map(({ stance, areaId }) => [stance, areaId]),
  ).toEqual([
    ["support", "D"],
    ["ranged", "F"],
  ]);
  expect(finished.entities.find((entity) => entity.id === actorId)?.areaId).toBe("F");
  expect(finished.encounter!.deck.filter((side) => side === "monster")).toHaveLength(1);
  expect(finished.encounter!.turn.type).toBe("awaitingInitiative");
  expect(applyCommand(attacked, { type: "resolveShuffles" })).toEqual(resolved);
});
