import { expect, it } from "vitest";
import { applyCommand } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createCompactQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { wealdFaceTheThreatNaturalActOnePrefix } from "../../helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_ONE_CAMPAIGN_SURVIVAL_DRIVE } from "../../helpers/weald-face-the-threat-natural-seed-scan";
import { wealdTaskSources } from "../../helpers/weald-task-battle";

it("荒野 Standard 种子 56，公会训练永久移出后医疗事件仍可完成，读回不重复弃牌或掷骰", () => {
  const prefix = wealdFaceTheThreatNaturalActOnePrefix(
    56,
    WEALD_NATURAL_ACT_ONE_CAMPAIGN_SURVIVAL_DRIVE,
  );
  const { commands, start } = prefix;
  const index = commands.findIndex(
    (c) => c.type === "resolveChoice" && c.choiceId.startsWith("hamlet-medical:"),
  );
  const decision = commands[index];
  if (decision?.type !== "resolveChoice") throw new Error("未到达医疗事件");
  let game = createCoreDungeonQuest(
    start.seed,
    start.questId,
    start.mode,
    start.party,
    wealdTaskSources,
    true,
    null,
    start.contentPacks,
    start.initialQuestDrawMode,
  );
  for (const command of commands.slice(0, index)) {
    const result = applyCommand(game, command);
    if (result.events.some((e) => e.type === "commandRefused"))
      throw new Error("医疗前的合法路径发生变化 " + command.type);
    game = result.state;
  }
  const reload = (state: typeof game, n: number) => {
    const save = createCompactQuestSave(start, commands.slice(0, n), state, wealdTaskSources);
    return loadQuestSave(structuredClone(save), wealdTaskSources).game;
  };
  const before = reload(game, index);
  const prior = before.dungeon!;
  expect(prior.hamlet).toMatchObject({
    active: "hamlet_event:p011",
    permanentlyRemoved: ["hamlet_event:p015"],
  });
  expect(prior.hamlet!.deck).toHaveLength(14);
  expect(prior.heroes.find((h) => h.id === decision.optionId)?.diseaseId).toBe("disease:p004");
  const resolved = applyCommand(before, decision);
  const after = reload(resolved.state, index + 1);
  const d = after.dungeon!;
  expect(d.hamlet).toMatchObject({
    phase: "awaitingCaretaker",
    active: null,
    preparationDays: 3,
    permanentlyRemoved: ["hamlet_event:p015"],
  });
  expect(d.hamlet!.deck).toHaveLength(15);
  expect(d.hamlet!.deck).toContain("hamlet_event:p011");
  expect(d.hamlet!.deck).not.toContain("hamlet_event:p015");
  expect(d.cursor - prior.cursor).toBe(14);
  expect(d.heroes.find((h) => h.id === decision.optionId)?.diseaseId).toBeNull();
  expect(d.conditions!.diseaseDiscard).toEqual([
    ...prior.conditions!.diseaseDiscard,
    "disease:p004",
  ]);
  const repeated = applyCommand(after, decision);
  expect(repeated.events.some((e) => e.type === "commandRefused")).toBe(true);
  expect(repeated.state).toEqual(after);
  expect(prefix.game.dungeon?.campaignFailure).toBe("noWaitingHeroes");
});
