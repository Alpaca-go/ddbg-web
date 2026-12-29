import { expect, it } from "vitest";
import { applyCommand, type Command } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { canResumeDrawnCurio } from "../../../src/shared/dungeon/dungeon-curio";
import {
  createCompactQuestSave,
  createQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import {
  computeRuleStateDigest,
  projectRuleStateCore,
} from "../../../src/shared/quest/rule-state-projection";
import { wealdFaceTheThreatNaturalActOnePrefix } from "../../helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_ONE_CAMPAIGN_SURVIVAL_DRIVE } from "../../helpers/weald-face-the-threat-natural-seed-scan";
import { wealdTaskSources as sources } from "../../helpers/weald-task-battle";

// 核心盒与荒野的 Standard 自然路径。整条前缀和中途读回都使用正式命令及可信目录。
function trace(seed: number, count: number, survival = true) {
  const { commands, start } = wealdFaceTheThreatNaturalActOnePrefix(
    seed,
    survival
      ? WEALD_NATURAL_ACT_ONE_CAMPAIGN_SURVIVAL_DRIVE
      : { skillFallback: true, handleDeaths: true },
  );
  expect(commands.length).toBeGreaterThan(count);
  let game = createCoreDungeonQuest(
    start.seed,
    start.questId,
    start.mode,
    start.party,
    sources,
    true,
    null,
    start.contentPacks,
    start.initialQuestDrawMode,
  );
  const log: Command[] = [];
  function take(command: Command) {
    const result = applyCommand(game, command);
    if (result.events.some((e) => e.type === "commandRefused"))
      throw new Error(command.type + " " + result.events.at(-1)?.message);
    log.push(command);
    game = result.state;
    return result;
  }
  for (const command of commands.slice(0, count)) take(command);
  return {
    start,
    log,
    take,
    game: () => game,
    next: () => commands[log.length]!,
    step: () => take(commands[log.length]!),
    reload() {
      const save = createCompactQuestSave(start, log, game, sources);
      game = loadQuestSave(structuredClone(save), sources).game;
      expect(computeRuleStateDigest(game)).toBe(save.stateDigest);
      return game.dungeon!;
    },
  };
}

it.each([
  [11, 267, "awaitingScoutAhead"],
  [122, 165, "ready"],
  [64, 235, "awaitingReplacement"],
] as const)(
  "先知入场压力，种子 %i 的 v1 与 v2 旧停点逐条验真后恢复正确的后续步骤",
  (seed, step, phase) => {
    const run = trace(seed, step - 1);
    const command = run.next();
    // 只重现旧版在入场时选择的续接路径，检定、牌堆与英雄状态均由相同命令产生。
    const previous = applyCommand({ ...run.game(), legacyEntryPressure: true }, command);
    const { legacyEntryPressure: _legacy, ...old } = previous.state;
    expect(_legacy).toBe(true);
    const current = run.step();
    const game = current.state,
      d = game.dungeon!;
    expect(d.phase).toBe(phase);
    expect(d.exploration).toBeFalsy();
    expect(d.cursor).toBe(old.dungeon!.cursor);
    expect(d.resolveDecks).toEqual(old.dungeon!.resolveDecks);
    expect(d.heroes.map((h) => h.resolveCardId)).toEqual(
      old.dungeon!.heroes.map((h) => h.resolveCardId),
    );
    for (const h of d.heroes) if (h.combat) expect(h.combat.stress).toBe(h.stress);
    const full = {
      ...createQuestSave(run.start, run.log, game, sources),
      snapshot: JSON.parse(JSON.stringify(old)),
    };
    const compact = {
      ...createCompactQuestSave(run.start, run.log, game, sources),
      snapshot: projectRuleStateCore(old),
      stateDigest: computeRuleStateDigest(old),
    };
    for (const save of [full, compact]) {
      const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
      expect(computeRuleStateDigest(restored.game)).toBe(computeRuleStateDigest(game));
      expect(restored.commands).toHaveLength(step);
      expect(restored.game).not.toHaveProperty("legacyEntryPressure");
      expect(() =>
        loadQuestSave(
          { ...save, snapshot: { ...(save.snapshot as object), unexpected: true } },
          sources,
        ),
      ).toThrow();
    }
    expect(() =>
      loadQuestSave({ ...compact, stateDigest: computeRuleStateDigest(game) }, sources),
    ).toThrow();
    if (seed === 11) {
      expect(d.nextQuestRoomReveals).toBe(2);
      expect(current.pendingChoice?.id).toBe(d.pending?.id);
      run.step();
      expect(run.reload().nextQuestRoomReveals).toBe(1);
      run.step();
      expect(run.game().dungeon!.cursor).toBe(d.cursor);
    }
    if (seed === 64) {
      expect(d.heroes.filter((h) => h.dead)).toHaveLength(2);
      while (run.log.length < 248) run.step();
      expect(run.log.at(-1)?.type).toBe("joinPreparedReplacements");
      expect(run.reload().heroes.filter((h) => !h.dead)).toHaveLength(4);
    }
    expect(run.game().dungeon!.phase).toBe("ready");
    expect(run.take({ type: "beginDungeonExploration" }).state.dungeon?.pending?.id).toMatch(
      /^dungeon-route:/,
    );
  },
);

it("取骨守卫战后补人，不重打守卫、不跳过两次行动，旧入队指令也能继续拾取", () => {
  const run = trace(38, 262, false);
  const before = run.game();
  const legacy = applyCommand(before, { type: "joinPreparedReplacements" });
  expect(legacy.state.dungeon?.phase).toBe("ready");
  expect(
    applyCommand(legacy.state, { type: "resolveDungeonRoom" }).state.dungeon?.pending?.id,
  ).toMatch(/^dungeon-objective-recover:/);
  expect(run.next()).toMatchObject({ type: "joinPreparedReplacements", resumeObjective: true });
  run.step();
  const room = run.reload();
  expect(room.phase).toBe("awaitingRoom");
  expect(room.roomResolution).toMatchObject({
    kind: "objective",
    actionsRemaining: 2,
    completed: false,
  });
  expect(applyCommand(run.game(), { type: "beginDungeonExploration" }).events[0]?.type).toBe(
    "commandRefused",
  );
  run.step();
  run.step();
  expect(run.reload().roomResolution?.actionsRemaining).toBe(1);
  run.step();
  const done = run.game().dungeon!;
  expect(done.rooms.find((r) => r.id === room.position)?.cleared).toBe(true);
  expect(done.cursor).toBe(room.cursor);
  expect(done.phase).toBe("ready");
});

it("探索时用火把触发女巫威胁，意志检定后保留已抽奇物。旧档重复选骰处也不再抽牌", () => {
  const run = trace(114, 643, false);
  const before = run.game();
  const choice = run.next();
  if (choice.type !== "resolveChoice" || !choice.keepDrawnCurio)
    throw new Error("未到达探索奇物的火把选择");
  const { keepDrawnCurio: _keep, ...legacy } = choice;
  expect(_keep).toBe(true);
  const old = applyCommand(before, legacy).state;
  expect(canResumeDrawnCurio(old.dungeon!)).toBe(true);
  const roll = old.dungeon!.curio!.active!.rollId;
  const selected: Command = {
    type: "resolveChoice",
    choiceId: old.dungeon!.pending!.id,
    optionId: roll,
  };
  const earlier = applyCommand(old, selected).state;
  const saved = createCompactQuestSave(run.start, [...run.log, legacy, selected], earlier, sources);
  const restored = loadQuestSave(saved, sources).game;
  expect(canResumeDrawnCurio(restored.dungeon!)).toBe(true);
  const result = run.step();
  expect(result.events.some((e) => e.type === "resolveTested")).toBe(true);
  const drawn = run.reload();
  expect(drawn.phase).toBe("awaitingCurio");
  expect(drawn.curio?.active).toMatchObject({
    cardId: "curio:weald:p006",
    protected: true,
    rollId: roll,
  });
  expect(drawn.explorationSetup!.provisions.length).toBe(
    before.dungeon!.explorationSetup!.provisions.length - 1,
  );
  expect(drawn.curio!.deck!.length).toBe(before.dungeon!.curio!.deck!.length - 1);
  const resolved = run.take({ type: "resolveDungeonCurio" });
  for (const g of [old, restored]) {
    const resumed = applyCommand(g, { type: "resolveDungeonCurio" });
    const d = resumed.state.dungeon!;
    expect(resumed.events.some((e) => e.type === "commandRefused")).toBe(false);
    expect(d.curio).toEqual(resolved.state.dungeon?.curio);
    expect(d.explorationSetup?.provisions).toEqual(
      resolved.state.dungeon?.explorationSetup?.provisions,
    );
    expect(d.cursor).toBe(resolved.state.dungeon?.cursor);
  }
});

it("旧命令离开完全未取骨的目标房后，异地陷阱能开始分配，原目标不清理、不发奖", () => {
  const run = trace(38, 262, false);
  run.take({ type: "joinPreparedReplacements" });
  // 原日志两次探索。只选择公开的目标、骰子顺序和应对方式，实际骰面和抽牌来自种子。
  const route = (destination: string, choices: readonly string[]) => {
    run.take({ type: "beginDungeonExploration" });
    const choose = (optionId: string) => {
      const pending = run.game().dungeon!.pending!;
      run.take({ type: "resolveChoice", choiceId: pending.id, optionId });
    };
    choose(destination);
    run.take({ type: "rollDungeonExploration" });
    for (const action of choices) {
      if (action === "resolveDungeonCurio") run.take({ type: action });
      else choose(action);
    }
  };
  route("D", [
    "hero-2:1",
    "attack",
    "hero-2:2",
    "suffer",
    "hero-0:1",
    "suffer",
    "hero-0:2",
    "draw",
    "resolveDungeonCurio",
    "hero-3:1",
    "suffer",
    "hero-3:2",
    "attack",
    "replacement-1:1",
    "draw",
    "resolveDungeonCurio",
    "replacement-1:2",
  ]);
  route("A", [
    "hero-2:1",
    "suffer",
    "hero-2:2",
    "attack",
    "hero-0:1",
    "attack",
    "hero-0:2",
    "draw",
    "resolveDungeonCurio",
    "equip:hero-2",
    "hero-3:1",
    "suffer",
    "hero-3:2",
    "draw",
    "resolveDungeonCurio",
    "replacement-1:1",
    "attack",
    "replacement-1:2",
    "suffer",
  ]);
  const prior = run.reload();
  expect(prior.roomResolution).toMatchObject({
    kind: "objective",
    roomId: "G",
    actionsRemaining: 2,
    completed: false,
  });
  run.take({ type: "resolveDungeonRoom" });
  const trap = run.reload();
  expect(trap.roomResolution?.roomId).toBe("A");
  expect(trap.pending?.id).toMatch(/^dungeon-trap-hero:/);
  expect(trap.rooms).toEqual(prior.rooms);
  expect(trap.gold).toBe(prior.gold);
  expect(applyCommand(run.game(), { type: "resolveDungeonRoom" }).events[0]?.type).toBe(
    "commandRefused",
  );
});
