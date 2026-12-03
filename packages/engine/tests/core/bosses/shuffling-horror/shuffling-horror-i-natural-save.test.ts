import { createCoreDungeonQuest } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import { expect, it } from "vitest";
import { applyCommand } from "../../../../src/shared/core/command";
import type { Command, GameState } from "../../../../src/shared/core/command";
import { coreQuestSources } from "../../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../../helpers/natural-quest";
import { createQuestSave, loadQuestSave } from "../../../../src/shared/quest/quest-save";
import { SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID } from "../../../../src/core/bosses/shuffling-horror/darkest-shuffling-horror-combat-runtime";

const preShufflingSources = (): CoreQuestSources => ({
  ...coreQuestSources,
  catalog: {
    ...coreQuestSources.catalog,
    monsters: coreQuestSources.catalog.monsters.filter(
      (c) => c.id !== SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
    ),
  },
});

it("Shuffling Horror I固定自然路线：战斗停止点或胜利回村严格回放", () => {
  const start = {
    seed: 269,
    questId: "quest:p016",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const checkpoints: { state: GameState; count: number }[] = [];
  let count = 0;
  let boundRoom: { state: GameState; count: number } | undefined;
  const run = naturalQuest(269, "quest:p016", true, coreQuestSources, 2, {
    handleDeaths: true,
    observe(state, command) {
      count++;
      if (
        command.type === "prepareDungeonBattle" &&
        state.dungeon?.roomCards?.active?.cardId === "room:darkest:10"
      )
        boundRoom = { state, count };
      if (
        command.type === "deployShufflingHorrorI" ||
        (state.battle?.roomName === "Shuffling Horror Room" && command.type === "startBattle")
      )
        checkpoints.push({ state, count });
    },
  });
  expect(boundRoom).toBeDefined();
  const deployedCheckpoint = checkpoints[0]!;
  for (const point of [boundRoom!, deployedCheckpoint]) {
    const saved = createQuestSave(
      start,
      run.commands.slice(0, point.count),
      point.state,
      coreQuestSources,
    );
    const legacy = JSON.parse(JSON.stringify(saved));
    const dungeon = legacy.snapshot.dungeon;
    dungeon.darkest.bossEncounterPlan.wiringHold =
      "Undulations + Echoing Disassembly 召唤（含先攻洗入，R-034）+ Lacerate Acc 已接；生产部署 deployShufflingHorrorI（R-163/R-182）；autoMonsterTurn 已接（Undulations 走专用运行时，召唤落真实 room tile 区域）；Echoing 仍走显式命令";
    const active = dungeon.roomCards.active;
    active.blockedReason =
      point === deployedCheckpoint
        ? "Shuffling Horror 已按 R-182 部署：Boss 进攻/H，四英雄按 R-163 姿态区；等待显式 startBattle 洗先攻（combatReady: true）。"
        : active.blockedReason.replace(
            "下一步 deployShufflingHorrorI。保留专属房间牌。",
            "下一步 deployShufflingHorrorI（R-182）。保留原牌，不改抽遗迹房间（R36 / R-048）。",
          );
    expect(loadQuestSave(legacy, coreQuestSources).game).toEqual(point.state);
    dungeon.darkest.bossEncounterPlan.actorCardIds = [];
    expect(() => loadQuestSave(legacy, coreQuestSources)).toThrow(/快照/);
  }
  // R-190、R-201、R-218：保留种子与策略；输赢不作为流程验收目标。
  if (run.stopReason !== null) {
    expect(run.stopReason).toBe("battle halted: heroesDefeated");
    expect(run.state.battle?.encounter?.turn).toMatchObject({
      type: "halted",
      reason: "heroesDefeated",
    });
    expect(checkpoints).toHaveLength(2);
    for (const checkpoint of [...checkpoints, { state: run.state, count: run.commands.length }]) {
      const saved = createQuestSave(
        start,
        run.commands.slice(0, checkpoint.count),
        checkpoint.state,
        coreQuestSources,
      );
      expect(loadQuestSave(JSON.parse(JSON.stringify(saved)), coreQuestSources).game).toEqual(
        checkpoint.state,
      );
      const forged = JSON.parse(JSON.stringify(saved));
      forged.snapshot.dungeon.gold++;
      expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
    }
    return;
  }
  expect(run.stopReason).toBeNull();
  expect(run.commands[0]!.type).toBe("rollDungeonProvisions");
  expect(run.commands.filter((c) => c.type === "deployShufflingHorrorI")).toHaveLength(1);
  expect(checkpoints).toHaveLength(2);
  const deployed = checkpoints[0]!.state.battle!;
  expect(
    deployed.entities.find((e) => e.monsterCardId === SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID),
  ).toMatchObject({
    life: 109,
    wounds: 0,
    dead: false,
    areaId: "H",
  });
  const started = checkpoints[1]!.state.battle!;
  expect(started.encounter!.deck).toHaveLength(6);
  expect(run.state.dungeon).toMatchObject({
    bossQuestVictory: true,
    phase: "exited",
  });
  expect(run.state.dungeon!.questSummary).toMatchObject({
    xpPerHero: 3,
    stagecoachXp: 3,
    awarded: false,
  });
  expect(run.events.some((e) => e.type === "battleFinished" && e.outcome === "victory")).toBe(true);
  for (const checkpoint of checkpoints) {
    const save = createQuestSave(
      start,
      run.commands.slice(0, checkpoint.count),
      checkpoint.state,
      coreQuestSources,
    );
    expect(loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources).game).toEqual(
      checkpoint.state,
    );
    const forged = JSON.parse(JSON.stringify(save));
    forged.snapshot.battle.entities.find(
      (e: { monsterCardId?: string }) =>
        e.monsterCardId === SHUFFLING_HORROR_COMBAT_MONSTER_CARD_ID,
    ).wounds++;
    expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
  }
  let game = run.state;
  const commands: Command[] = [...run.commands];
  const before = game.dungeon!;
  for (const type of ["beginReturnToHamlet", "finishReturnToHamlet"] as const) {
    const command = { type };
    const result = applyCommand(game, command);
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    game = result.state;
    commands.push(command);
  }
  expect(game.dungeon!.phase).toBe("inHamlet");
  expect(game.dungeon!.heroes.map((h) => h.xp)).toEqual(before.heroes.map((h) => (h.xp ?? 0) + 3));
  expect(game.dungeon!.stagecoachXp).toBe((before.stagecoachXp ?? 0) + 3);
  const saved = createQuestSave(start, commands, game, coreQuestSources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(saved)), coreQuestSources).game).toEqual(game);
  const forged = JSON.parse(JSON.stringify(saved));
  forged.snapshot.dungeon.gold++;
  expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
  expect(applyCommand(game, { type: "finishReturnToHamlet" }).state).toBe(game);
}, 120000);

it("preShufflingHorror旧目录须完整重放后升级；篡改拒绝", () => {
  const start = {
    seed: 269,
    questId: "quest:p016",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const previous = preShufflingSources();
  const oldGame = createCoreDungeonQuest(
    269,
    start.questId,
    start.mode,
    start.party,
    previous,
    true,
  );
  const saved = createQuestSave(start, [], oldGame, previous);
  expect(
    loadQuestSave(JSON.parse(JSON.stringify(saved)), coreQuestSources, [previous]).game,
  ).toEqual(
    createCoreDungeonQuest(269, start.questId, start.mode, start.party, coreQuestSources, true),
  );
  for (const field of ["gold", "cursor"] as const) {
    const forged = JSON.parse(JSON.stringify(saved));
    forged.snapshot.dungeon[field]++;
    expect(() => loadQuestSave(forged, coreQuestSources, [previous])).toThrow();
  }
}, 30000);
