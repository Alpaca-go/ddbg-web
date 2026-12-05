import { expect, it } from "vitest";
import {
  COVE_PELAGIC_SHAMAN_CARD_ID,
  COVE_SQUIFFY_GHAST_CARD_ID,
} from "../../../../../data/src/cove/monsters/monster-pool";
import { COVE_BOSS_DESCRIPTION_CARD_ID } from "../../../../src/cove/catalog";
import { nextBattleRoll } from "../../../../src/shared/battle/battle-roll";
import { applyCommand, type Command, type GameState } from "../../../../src/shared/core/command";
import {
  applyCoveBossCommand as apply,
  createCoveBossObjective,
} from "../../../helpers/cove-boss-encounter";

function run(state: GameState, command: Command) {
  const result = applyCommand(state, command);
  expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  return result;
}

it("Siren 部署接纳本次出征有效的铁匠临时技能", () => {
  const objective = createCoveBossObjective("siren", 2, COVE_BOSS_DESCRIPTION_CARD_ID.siren[2]!);
  const entered = apply(objective, { type: "prepareDungeonBattle" });
  const actor = entered.dungeon!.heroes[0]!;
  const planned = {
    ...actor,
    skillIds: actor.skillIds!.map((id) =>
      id === "hero_skill:core:h01:p001" ? "hero_skill:core:h01:p002" : id,
    ),
    nextQuestSkillUpgrades: [
      { originalSkillId: "hero_skill:core:h01:p001", temporarySkillId: "hero_skill:core:h01:p002" },
    ],
  };
  const withActor = (hero: typeof actor): GameState => ({
    ...entered,
    dungeon: { ...entered.dungeon!, heroes: [hero, ...entered.dungeon!.heroes.slice(1)] },
  });
  expect(
    apply(withActor(planned), { type: "deploySiren" }).battle?.entities.find(
      (entity) => entity.id === actor.id,
    )?.skillIds,
  ).toContain("hero_skill:core:h01:p002");
  expect(
    applyCommand(withActor({ ...planned, nextQuestSkillUpgrades: [] }), { type: "deploySiren" })
      .events,
  ).toContainEqual(expect.objectContaining({ type: "commandRefused" }));
});

function withMonsterTurn(
  state: GameState,
  actorId: string,
  selectionRoll: number,
  actorAreaId: string,
) {
  const battle = state.battle!;
  const cursor = Array.from({ length: 1000 }, (_, offset) => battle.rngCursor + offset).find(
    (index) =>
      nextBattleRoll(state.seed, index) === selectionRoll &&
      nextBattleRoll(state.seed, index + 1) === 4,
  );
  expect(cursor).toBeDefined();
  return {
    ...state,
    battle: {
      ...battle,
      rngCursor: cursor!,
      entities: battle.entities.map((e) => {
        if (e.side === "hero") return { ...e, areaId: "H" };
        return e.id === actorId ? { ...e, areaId: actorAreaId } : e;
      }),
      encounter: {
        ...battle.encounter!,
        deck: ["hero", "monster", "hero"],
        turn: { type: "monster", actorId },
      },
    },
  } satisfies GameState;
}

function summonWithSiren(skillSlot: 1 | 2) {
  const objective = createCoveBossObjective("siren", 3, "boss_ability:cove:p009");
  const entered = apply(objective, { type: "prepareDungeonBattle" });
  const started = apply(apply(entered, { type: "deploySiren" }), { type: "startBattle" });
  const actorId = started.battle!.entities.find(
    (e) => e.monsterCardId === "monster_large:cove:p008",
  )!.id;
  const state = withMonsterTurn(
    started,
    actorId,
    skillSlot === 1 ? 4 : 8,
    skillSlot === 1 ? "D" : "J",
  );
  const prepared = apply(state, { type: "prepareMonsterAction", actorId });
  const action = prepared.battle!.monsterAction!;
  expect(action.skillSlot).toBe(skillSlot);
  return run(prepared, { type: "playMonsterSkill", actorId, skillSlot, targetId: action.targetId });
}

it.each([
  [1, COVE_SQUIFFY_GHAST_CARD_ID],
  [2, COVE_PELAGIC_SHAMAN_CARD_ID],
] as const)("Siren III 技能 %i 结算后召唤 %s 并加入本轮先攻", (skillSlot, summonedId) => {
  const result = summonWithSiren(skillSlot);
  const battle = result.state.battle!;
  expect(battle.entities.filter((e) => !e.dead && e.monsterCardId === summonedId)).toEqual([
    expect.objectContaining({ side: "monster", stance: "ranged", areaId: "J" }),
  ]);
  expect(battle.encounter!.deck.filter((side) => side === "monster")).toHaveLength(2);
  const attackIndex = result.events.findIndex(
    (event) => event.type === "monsterSkillTargetsResolved",
  );
  const summonIndex = result.events.findIndex(
    (event) => event.type === "dungeonUpdated" && event.message.includes("Siren ·"),
  );
  expect(attackIndex).toBeGreaterThanOrEqual(0);
  expect(summonIndex).toBeGreaterThan(attackIndex);
});

it("Offkilter Jig 共用攻骰，并按姿态顺序逐人先加压力再抽负面怪癖（Q-193）", () => {
  const summoned = summonWithSiren(1).state;
  const battle = summoned.battle!;
  const ghast = battle.entities.find((e) => e.monsterCardId === COVE_SQUIFFY_GHAST_CARD_ID)!;
  const firstHero = battle.entities.find((e) => e.side === "hero" && e.stance === "aggressive")!;
  const ready = withMonsterTurn(
    {
      ...summoned,
      battle: {
        ...battle,
        entities: battle.entities.map((e) => {
          if (e.id === firstHero.id)
            return { ...e, quirkIds: ["quirk:p001", "quirk:p002", "quirk:p018"] };
          return e.side === "hero"
            ? e
            : { ...e, stance: e.id === ghast.id ? "aggressive" : "ranged" };
        }),
      },
    },
    ghast.id,
    10,
    "D",
  );
  const prepared = apply(ready, { type: "prepareMonsterAction", actorId: ghast.id });
  expect(prepared.battle?.monsterAction?.skillSlot).toBe(2);
  const attack = run(prepared, {
    type: "playMonsterSkill",
    actorId: ghast.id,
    skillSlot: 2,
    targetId: prepared.battle!.monsterAction!.targetId,
  });
  const events = [...attack.events];
  let current = attack;
  for (let count = 0; count < 4 && current.state.battle!.shuffleIntents.length; count++) {
    const choice = current.pendingChoice;
    current = run(
      current.state,
      choice
        ? { type: "resolveChoice", choiceId: choice.id, optionId: choice.options[0]!.id }
        : { type: "resolveShuffles" },
    );
    events.push(...current.events);
  }
  expect(current.state.battle!.shuffleIntents).toEqual([]);
  const replacement = current.pendingChoice!;
  expect(replacement).toMatchObject({
    actorId: firstHero.id,
    options: [
      expect.objectContaining({ id: "quirk:p001" }),
      expect.objectContaining({ id: "quirk:p002" }),
    ],
  });
  expect(
    events
      .filter((event) => event.type === "monsterTargetEffectsResolved")
      .map((event) => event.entityId),
  ).toEqual([firstHero.id]);
  const completed = run(current.state, {
    type: "resolveChoice",
    choiceId: replacement.id,
    optionId: "quirk:p001",
  });
  expect(completed.pendingChoice).toBeUndefined();
  events.push(...completed.events);
  const hits = events.filter((event) => event.type === "monsterSkillTargetsResolved");
  expect(hits).toHaveLength(1);
  expect(hits[0]).toMatchObject({ roll: 4 });
  const targets = hits[0]!.resolutions.map((entry) => entry.targetId);
  expect(targets).toHaveLength(4);
  expect(
    events.flatMap((event) =>
      event.type === "monsterTargetEffectsResolved"
        ? [[event.entityId, "stress"]]
        : event.type === "passiveTriggered" && event.trigger === "negativeQuirkAcquired"
          ? [[event.entityId, "quirk"]]
          : [],
    ),
  ).toEqual(
    targets.flatMap((id) => [
      [id, "stress"],
      [id, "quirk"],
    ]),
  );
});
