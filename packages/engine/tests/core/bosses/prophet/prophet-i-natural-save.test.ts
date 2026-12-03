import { createCoreDungeonQuest } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import { expect, it } from "vitest";
import { applyCommand } from "../../../../src/shared/core/command";
import type { Command, GameState } from "../../../../src/shared/core/command";
import { coreQuestSources } from "../../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../../helpers/natural-quest";
import { createQuestSave, loadQuestSave } from "../../../../src/shared/quest/quest-save";

it("Prophet I从任务起点自然探索、击败与回村；战斗中及回村存档严格回放", () => {
  const start = {
    seed: 5,
    questId: "quest:p019",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const checkpoints: { state: GameState; count: number }[] = [];
  let count = 0;
  const run = naturalQuest(5, "quest:p019", false, coreQuestSources, 2, {
    observe(state, command) {
      count++;
      if (
        command.type === "deployProphetI" ||
        (state.battle?.roomName === "Prophet Room" && command.type === "startBattle")
      )
        checkpoints.push({ state, count });
    },
  });
  expect(run.stopReason).toBeNull();
  expect(run.commands[0]!.type).toBe("establishImminentThreat");
  expect(run.commands.filter((c) => c.type === "deployProphetI")).toHaveLength(1);
  expect(checkpoints).toHaveLength(2);
  expect(run.events.some((e) => e.message.includes("Calamitous"))).toBe(true);
  expect(run.events.some((e) => e.message.includes("Rubble of Ruin"))).toBe(true);
  const deployed = checkpoints[0]!.state.battle!;
  expect(deployed.entities.find((e) => e.id === "boss:prophet:1")).toMatchObject({
    life: 79,
    wounds: 0,
    dead: false,
    areaId: "E",
  });
  expect(run.state.dungeon).toMatchObject({
    campaignLevel: 1,
    bossQuestVictory: true,
    defeatedRuinsBossIdentities: ["prophet"],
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
    const legacy = JSON.parse(JSON.stringify(save));
    const active = legacy.snapshot.dungeon.roomCards.active;
    active.blockedReason =
      "Prophet I 已按 R-173 部署：Boss 进攻姿态/E，英雄按姿态部署 C/D/H；等待显式 startBattle 洗先攻。完整 Boss 准入与 combatReady 停点保持。";
    expect(loadQuestSave(legacy, coreQuestSources).game).toEqual(checkpoint.state);
    active.tileId = "room_tile:ruins:12";
    expect(() => loadQuestSave(legacy, coreQuestSources)).toThrow(/快照/);

    const forged = JSON.parse(JSON.stringify(save));
    forged.snapshot.battle.entities.find((e: { id: string }) => e.id === "boss:prophet:1").wounds++;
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

it("p019旧占位计划须完整重放后仅升级计划；组合旧入口与篡改拒绝", () => {
  const start = {
    seed: 5,
    questId: "quest:p019",
    mode: "radiant",
    party: naturalParty,
    bossEdgeRooms: true,
  } as const;
  const initial = createCoreDungeonQuest(
    5,
    start.questId,
    start.mode,
    start.party,
    coreQuestSources,
    true,
  );
  const command = { type: "establishImminentThreat" } as const;
  const fixed = applyCommand(initial, command).state;
  expect(fixed.dungeon!.activeBossThreatScriptId).toBe("boss:ruins:prophet:1");
  expect(fixed.dungeon!.faceTheThreatEmbarkPlan!.resolvedScriptId).toBe("boss:ruins:prophet:1");
  const saved = createQuestSave(start, [command], fixed, coreQuestSources);
  for (const oldSetup of [false, true]) {
    // 明示旧格式兼容夹具；来源是可信入口生成的占位计划，不读取存档内容补造规则。
    const legacy = JSON.parse(JSON.stringify(saved));
    legacy.snapshot.dungeon.faceTheThreatEmbarkPlan = initial.dungeon!.faceTheThreatEmbarkPlan;
    if (oldSetup) {
      delete legacy.snapshot.dungeon.campaignLevel;
      legacy.snapshot.dungeon.explorationSetup.dungeonLevel = 3;
    }
    expect(loadQuestSave(legacy, coreQuestSources).game).toEqual(fixed);
    for (const field of ["gold", "cursor"] as const) {
      const forged = structuredClone(legacy);
      forged.snapshot.dungeon[field]++;
      expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
    }
    const forged = structuredClone(legacy);
    forged.snapshot.dungeon.faceTheThreatEmbarkPlan.combatEntry.combatMonsterCardId =
      "monster_medium:p092";
    expect(() => loadQuestSave(forged, coreQuestSources)).toThrow();
  }
}, 30000);
