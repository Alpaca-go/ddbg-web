import { describe, expect, it } from "vitest";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import {
  darkestOrdinaryDeploymentHold,
  prepareDarkestOrdinaryMonsterDeployment,
} from "../../../src/core/monsters/darkest-ordinary-monster-deploy";
import {
  darkestMidBossDeploymentHold,
  prepareDarkestMidBossDeployment,
} from "../../../src/core/bosses/darkest/darkest-mid-boss-runtime";

const quests = ["quest:p016", "quest:p017", "quest:p018"] as const;

function ok(game: GameState, command: Command) {
  const result = applyCommand(game, command);
  expect(
    result.events.some((e) => e.type === "commandRefused"),
    JSON.stringify(result.events),
  ).toBe(false);
  return result;
}

function ordinaryGuardedRoom(game: GameState) {
  const d = game.dungeon!;
  return d.rooms.find((room) => room.kind === "lair" || room.kind === "treasure")!;
}

function preparedOrdinary(game: GameState) {
  const d = game.dungeon!;
  const room = ordinaryGuardedRoom(game);
  return ok(
    {
      ...game,
      dungeon: { ...d, phase: "awaitingRoom", position: room.id },
    },
    { type: "prepareDungeonBattle" },
  );
}

describe("最暗普通房 26 牌堆部署", () => {
  it.each(quests)("%s：prepareDungeonBattle → 抽牌身份、26 张守恒、重复拒绝", (questId) => {
    const game = createCoreDungeonQuest(7, questId, "radiant", coreParty, coreQuestSources);
    const battlePrep = preparedOrdinary(game);
    const d0 = game.dungeon!;
    expect(battlePrep.state.dungeon!.roomCards!.active).toMatchObject({
      cardId: "room:darkest:07",
      tileId: "room_tile:darkest:07",
    });
    expect(battlePrep.state.dungeon!.cursor).toBe(d0.cursor);
    const deployed = ok(battlePrep.state, { type: "prepareDungeonMonsters" });
    const d = deployed.state.dungeon!;
    const darkest = d.darkest!;
    const deployment = darkest.ordinaryDeployment!;
    expect(deployment.roomId).toBe(d.position);
    expect(deployment.monsters.reduce((n, m) => n + m.stanceSlots, 0)).toBe(4);
    expect(deployment.monsters.every((m) => m.verified === false)).toBe(true);
    expect(deployment.monsters.every((m) => m.areaId === "C")).toBe(true);
    expect(deployment.blockedReason).toContain("Evil Eye");
    expect(deployment.blockedReason).toContain("按获批区域布置怪物");
    const ids = [
      ...(darkest.monsterDeckRemaining ?? []),
      ...(darkest.monsterDeckDiscarded ?? []),
      ...deployment.monsters.map((m) => m.instanceId),
    ];
    expect(ids.sort()).toEqual([...darkest.monsterDeck].sort());
    expect(new Set(ids).size).toBe(26);
    expect(darkestOrdinaryDeploymentHold(d)).toBe(deployment.blockedReason);
    expect(prepareDarkestOrdinaryMonsterDeployment(deployed.state)).toMatchObject({
      events: [{ type: "commandRefused" }],
    });
    expect(applyCommand(deployed.state, { type: "prepareDungeonMonsters" }).state).toBe(
      deployed.state,
    );
    const battle = applyCommand(deployed.state, { type: "startDungeonBattle" });
    expect(battle.state).toBe(deployed.state);
    const admitted = ok(deployed.state, { type: "deployDarkestOrdinaryEncounter" });
    expect(admitted.state.battle!.areas.find((a) => a.id === "E")?.evilGaze).toBe(true);
    expect(
      admitted.state
        .battle!.entities.filter((e) => e.side === "hero")
        .every((e) => e.areaId === "G"),
    ).toBe(true);
    expect(battle.events[0]).toMatchObject({
      type: "commandRefused",
      message: deployment.blockedReason,
    });
  });

  it.each(["quest:p018"] as const)(
    "%s：目标房走 deployMammothCystI，prepareDungeonMonsters 拒绝",
    (questId) => {
      const game = createCoreDungeonQuest(7, questId, "radiant", coreParty, coreQuestSources);
      const d = game.dungeon!;
      const room = d.rooms.find((entry) => entry.kind === "objective")!;
      const battlePrep = ok(
        { ...game, dungeon: { ...d, phase: "awaitingRoom", position: room.id } },
        { type: "prepareDungeonBattle" },
      );
      const deckBefore = battlePrep.state.dungeon!.darkest!.monsterDeck;
      expect(
        applyCommand(battlePrep.state, { type: "prepareDungeonMonsters" }).events.some(
          (e) => e.type === "commandRefused",
        ),
      ).toBe(true);
      expect(darkestMidBossDeploymentHold(battlePrep.state.dungeon!)).toContain(
        "deployMammothCystI",
      );
      const deployed = ok(battlePrep.state, { type: "deployMammothCystI" });
      expect(deployed.state.dungeon!.darkest!.bossDeployment).toBeUndefined();
      expect(deployed.state.dungeon!.darkest!.monsterDeck).toEqual(deckBefore);
      expect(prepareDarkestMidBossDeployment(deployed.state)).toMatchObject({
        events: [{ type: "commandRefused" }],
      });
    },
  );

  it("quest:p016：目标房走 deployShufflingHorrorI，prepareDungeonMonsters 拒绝", () => {
    const game = createCoreDungeonQuest(7, "quest:p016", "radiant", coreParty, coreQuestSources);
    const d = game.dungeon!;
    const room = d.rooms.find((entry) => entry.kind === "objective")!;
    const battlePrep = ok(
      { ...game, dungeon: { ...d, phase: "awaitingRoom", position: room.id } },
      { type: "prepareDungeonBattle" },
    );
    const deckBefore = battlePrep.state.dungeon!.darkest!.monsterDeck;
    expect(
      applyCommand(battlePrep.state, { type: "prepareDungeonMonsters" }).events.some(
        (e) => e.type === "commandRefused",
      ),
    ).toBe(true);
    expect(darkestMidBossDeploymentHold(battlePrep.state.dungeon!)).toContain(
      "deployShufflingHorrorI",
    );
    const deployed = ok(battlePrep.state, { type: "deployShufflingHorrorI" });
    expect(deployed.state.dungeon!.darkest!.bossDeployment).toBeUndefined();
    expect(deployed.state.dungeon!.darkest!.monsterDeck).toEqual(deckBefore);
  });

  it("quest:p017：目标房走 deployTemplarsI，prepareDungeonMonsters 拒绝", () => {
    const game = createCoreDungeonQuest(7, "quest:p017", "radiant", coreParty, coreQuestSources);
    const d = game.dungeon!;
    const room = d.rooms.find((entry) => entry.kind === "objective")!;
    const battlePrep = ok(
      { ...game, dungeon: { ...d, phase: "awaitingRoom", position: room.id } },
      { type: "prepareDungeonBattle" },
    );
    const deckBefore = battlePrep.state.dungeon!.darkest!.monsterDeck;
    expect(
      applyCommand(battlePrep.state, { type: "prepareDungeonMonsters" }).events.some(
        (e) => e.type === "commandRefused",
      ),
    ).toBe(true);
    expect(darkestMidBossDeploymentHold(battlePrep.state.dungeon!)).toContain("deployTemplarsI");
    const deployed = ok(battlePrep.state, { type: "deployTemplarsI" });
    expect(deployed.state.dungeon!.darkest!.bossDeployment).toBeUndefined();
    expect(deployed.state.dungeon!.darkest!.monsterDeck).toEqual(deckBefore);
  });
});
