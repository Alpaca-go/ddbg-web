import { expect, it } from "vitest";
import "./web-catalogs";
import {
  applyCommand,
  createCompactQuestSave,
  createQuestRecoveryCopy,
  loadQuestSave,
  prepareCompactQuestSave,
  type Command,
} from "@ddbg/engine";
import { wealdFaceTheThreatNaturalActOnePrefix } from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-prefix";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";

it("仪式厅只有攻击目标时保留拒绝提示，开局副本可换姿态后合法挤出", () => {
  const { start, commands, game } = wealdFaceTheThreatNaturalActOnePrefix(81, {
    skillFallback: true,
    handleDeaths: true,
  });
  expect(commands).toHaveLength(345);
  const actorId = game.battle!.monsterAction!.actorId;
  const move = campaignCommand(game, { type: "moveMonsterToRange", actorId });
  expect(move).toMatchObject({ allTrinkets: true, inventoryOverflow: true, chainCrowding: true });
  const denied = applyCommand(game, move);
  expect(denied.state).toBe(game);
  expect(denied.events).toEqual([
    expect.objectContaining({
      type: "commandRefused",
      blockedDisplacement: true,
      message: expect.stringContaining("H 区只有攻击目标"),
    }),
  ]);

  const input = prepareCompactQuestSave(start, commands, denied.state);
  const copy = createQuestRecoveryCopy(input, taskSources, "battle");
  expect(copy.commands).toEqual(commands.slice(0, 334));
  const loaded = loadQuestSave(copy, taskSources);
  let state = loaded.game;
  const log = [...loaded.commands];
  function step(c: Command) {
    const result = applyCommand(state, c);
    expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
    state = result.state;
    log.push(c);
  }
  for (const c of commands.slice(log.length, 341)) step(c);
  const take = (c: Command) => step(campaignCommand(state, c));
  take({ type: "changeStance", actorId: "hero-2", direction: "forward" });
  take({ type: "drawInitiative" });
  take({ type: "resolveChoice", choiceId: state.battle!.pending!.choice.id, optionId: "continue" });
  take({ type: "prepareMonsterAction", actorId });
  expect(state.battle!.monsterAction!.selectionRoll).toBe(
    game.battle!.monsterAction!.selectionRoll,
  );
  take({ type: "moveMonsterToRange", actorId });
  const decision = state.battle!.pending!.choice;
  expect(decision.options.map((o) => o.id)).toEqual([
    "replacement-6->B",
    "replacement-6->E",
    "replacement-6->G",
  ]);
  take({ type: "resolveChoice", choiceId: decision.id, optionId: "replacement-6->B" });
  const saved = createCompactQuestSave(start, log, state, taskSources);
  const after = loadQuestSave(saved, taskSources).game.battle!;
  expect(after.entities.find((e) => e.id === "replacement-6")?.areaId).toBe("B");
  expect(after.entities.find((e) => e.id === actorId)?.areaId).toBe("C");
  expect(after.monsterAction?.positioned).toBe(true);
}, 60_000);
