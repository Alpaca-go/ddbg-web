import { expect, it, vi } from "vitest";
import * as commandModule from "../../../src/shared/core/command";
import type { Command } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import {
  createQuestReplaySession,
  createCompactQuestSave,
  createQuestSave,
  prepareCompactQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import { coreParty, coreQuestSources as sources } from "../../helpers/core-quest";
import { computeRuleStateDigest } from "../../../src/shared/quest/rule-state-projection";

function run(seed = 1, option = 0) {
  const start = {
    seed,
    questId: "quest:p001" as const,
    mode: "radiant" as const,
    party: coreParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
  };
  const first: Command = { type: "rollDungeonProvisions" };
  const rolled = commandModule.applyCommand(
    createCoreDungeonQuest(seed, start.questId, start.mode, start.party, sources),
    first,
  ).state;
  const pending = rolled.dungeon!.pending!;
  const choice: Command = {
    type: "resolveChoice",
    choiceId: pending.id,
    optionId: pending.options[option]!.id,
  };
  const commands = [first, choice];
  const game = commandModule.applyCommand(rolled, choice).state;
  return {
    before: createCompactQuestSave(start, [first], rolled, sources),
    after: createCompactQuestSave(start, commands, game, sources),
    full: createQuestSave(start, commands, game, sources),
    prepared: prepareCompactQuestSave(start, commands, game),
  };
}
it("已验证的前缀只追加新命令，同档仍逐项核对，回退、分歧、跨局与完整旧档独立重放", () => {
  const session = createQuestReplaySession(sources);
  const a = run(),
    other = run(2),
    branch = run(1, 1);
  const reference = loadQuestSave(a.after, sources);
  const apply = vi.spyOn(commandModule, "applyCommandWithHistory");
  try {
    session.load(a.before);
    expect(apply).toHaveBeenCalledTimes(1);
    apply.mockClear();
    expect(session.verify(a.prepared)).toEqual(a.after);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply.mock.calls[0]![1]).toEqual(a.after.commands[1]);
    apply.mockClear();
    const same = session.load(a.after);
    expect(same.game.dungeon?.pending).toEqual(reference.game.dungeon?.pending);
    expect(same.eventLog).toEqual(reference.eventLog);
    expect(same.journal).toEqual(reference.journal);
    expect(apply).not.toHaveBeenCalled();
    session.load(a.full);
    expect(apply).toHaveBeenCalledTimes(2);
    apply.mockClear();
    for (const [save, count] of [
      [branch.after, 2],
      [other.after, 2],
      [a.before, 1],
    ] as const) {
      session.load(save);
      expect(apply).toHaveBeenCalledTimes(count);
      apply.mockClear();
    }
  } finally {
    apply.mockRestore();
  }
});
it("调用者改写输出、伪造状态或提交失败的后缀都不能污染下一次恢复", () => {
  const session = createQuestReplaySession(sources);
  const a = run();
  const loaded = session.load(a.before);
  const gold = loaded.game.dungeon!.gold;
  Object.assign(loaded.game.dungeon!, { gold: gold + 50 });
  loaded.eventLog.length = 0;
  loaded.commands.length = 0;
  const again = session.load(a.before);
  expect(again.game.dungeon!.gold).toBe(gold);
  expect(again.eventLog.length).toBeGreaterThan(0);
  expect(again.commands).toHaveLength(1);
  const forged = structuredClone(a.after);
  const wrong = loadQuestSave(a.after, sources).game;
  Object.assign(wrong.dungeon!, { gold: gold + 10 });
  Object.assign((forged.snapshot as { dungeon: object }).dungeon, { gold: gold + 10 });
  forged.stateDigest = computeRuleStateDigest(wrong);
  expect(() => session.load(forged)).toThrow(/不一致/);
  expect(() => session.verify({ ...a.prepared, projectedGame: "{}" })).toThrow();
  expect(() =>
    session.load({ ...a.after, commands: [...a.after.commands, { type: "notACommand" }] }),
  ).toThrow();
  expect(() =>
    session.load({ ...a.after, commands: [...a.after.commands, a.after.commands[1]] }),
  ).toThrow(/无法回放/);
  const apply = vi.spyOn(commandModule, "applyCommandWithHistory");
  try {
    const saved = session.verify(a.prepared);
    expect(apply).toHaveBeenCalledTimes(1);
    saved.commands.length = 0;
    expect(session.load(a.after).commands).toHaveLength(2);
    expect(() => session.load({ ...a.after, stateDigest: "sha256:" + "0".repeat(64) })).toThrow(
      /不一致/,
    );
    expect(() => session.load({ ...a.after, campaignLevel: 3 })).toThrow(/战役等级/);
    expect(() => session.load({ ...a.after, start: { ...a.after.start, seed: 9 } })).toThrow();
  } finally {
    apply.mockRestore();
  }
});

it("进度按实际接受的步骤递增，前缀从已验证处开始，错误与版本切换不冒报", () => {
  const sample = run();
  const updates: number[][] = [];
  const observe = (n: number, total: number) => updates.push([n, total]);
  const session = createQuestReplaySession(sources);
  session.load(sample.before, observe);
  expect(updates.splice(0)).toEqual([
    [0, 1],
    [1, 1],
  ]);
  session.load(sample.after, observe);
  expect(updates.splice(0)).toEqual([
    [1, 2],
    [2, 2],
  ]);
  session.load(sample.after, observe);
  expect(updates).toEqual([]);
  session.load(sample.full, observe);
  expect(updates.splice(0)).toEqual([
    [0, 2],
    [1, 2],
    [2, 2],
  ]);
  expect(() =>
    session.load(
      { ...sample.after, commands: [...sample.after.commands, sample.after.commands[1]] },
      observe,
    ),
  ).toThrow(/无法回放/);
  expect(updates).toEqual([[2, 3]]);
});
