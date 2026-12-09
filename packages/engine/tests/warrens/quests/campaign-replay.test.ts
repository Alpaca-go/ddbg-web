import { expect, it } from "vitest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command } from "../../../src/shared/core/command";
import { dungeonMonsterPoolThrough } from "../../../src/shared/core/monster-pool-runtime";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import {
  drawInitialQuestOffers,
  initialQuestDrawModes,
} from "../../../src/shared/hamlet/initial-quest-draw";
import {
  createCompactQuestSave,
  createQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { prepareHamlet } from "../../helpers/weald-face-the-threat-natural-prefix";

const packs = ["core", "warrens"] as const;
const sources = withWarrensQuestSources(coreQuestSources);
const seed = 2;
const drawMode = "hamlet-quest-draw:warrens-two";
const start: QuestStart = {
  seed,
  questId: "quest:p001",
  mode: "radiant",
  party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  contentPacks: [...packs],
  bossEdgeRooms: true,
  stygianRoomRules: "full",
};

it("旧正式战役首趟保持两张 Warrens 任务的牌序与混合怪物池", () => {
  expect(initialQuestDrawModes(packs)).toEqual([]);
  expect(initialQuestDrawModes(["core"], true)).toEqual([]);
  for (const optionId of ["split-ruins-warrens", "split-weald-warrens", "split-cove-warrens"]) {
    expect(initialQuestDrawModes(["core", "weald", "cove", "warrens"], true)).toContainEqual(
      expect.objectContaining({ optionId: `hamlet-quest-draw:${optionId}` }),
    );
  }
  const drawn = drawInitialQuestOffers(seed, packs, drawMode, true);
  expect(drawn).toMatchObject({
    offers: ["quest:warrens:p001", "quest:warrens:p002"],
    cursor: 1,
  });
  const questId = "quest:warrens:p001";
  const game = createCoreDungeonQuest(
    seed,
    questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    packs,
    drawMode,
    undefined,
    undefined,
    true,
  );
  expect(game.dungeon?.discardedQuests).toEqual(["quest:warrens:p002"]);
  expect(dungeonMonsterPoolThrough(game.dungeon!.monsterPool!, 1)).toHaveLength(46);
  const save = createQuestSave({ ...start, questId }, [], game, sources);
  expect(save.start.warrensLevelOneQuests).toBe(true);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(game);
  const legacy = createCoreDungeonQuest(
    seed,
    questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    packs,
  );
  const legacySave = createQuestSave({ ...start, questId }, [], legacy, sources);
  expect(legacySave.start.warrensLevelOneQuests).toBeUndefined();
  expect(dungeonMonsterPoolThrough(legacy.dungeon!.monsterPool!, 1)).toHaveLength(31);
  expect(loadQuestSave(JSON.parse(JSON.stringify(legacySave)), sources).game).toEqual(legacy);
});

it.each([3, 7])("旧正式战役经村庄抽选 Pork Chop、战斗、回村并重放（seed %i）", (seed) => {
  let game = createCoreDungeonQuest(
    seed,
    start.questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    packs,
    undefined,
    undefined,
    undefined,
    true,
  );
  const first = naturalQuest(seed, start.questId, false, sources, 4, {
    continueFrom: game,
    handleDeaths: true,
  });
  const log: Command[] = [...first.commands];
  game = prepareHamlet(first.state, log, { handleDeaths: true, skillFallback: true });
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    log.push(command);
    game = result.state;
  };
  step({ type: "offerNextQuest" });
  step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: drawMode });
  step({
    type: "resolveChoice",
    choiceId: game.dungeon!.pending!.id,
    optionId: "quest:warrens:p001",
  });
  expect(game.dungeon).toMatchObject({
    phase: "awaitingProvisions",
    questDistribution: { questId: "quest:warrens:p001" },
    monsterPool: { location: "warrens", warrensSourceVersion: "mixed-v1" },
    discardedQuests: expect.arrayContaining(["quest:p001", "quest:warrens:p002"]),
  });
  let localMonsterDeployed = false;
  const second = naturalQuest(seed, "quest:warrens:p001", true, sources, 4, {
    continueFrom: game,
    handleDeaths: true,
    survival: true,
    emergencyHeal: true,
    radiantScouting: true,
    observe(state, command) {
      if (command.type === "prepareDungeonMonsters")
        localMonsterDeployed ||=
          state.dungeon?.monsterPool?.active?.monsters.some((monster) =>
            monster.cardId.includes(":warrens:"),
          ) === true;
    },
  });
  expect(second.stopReason).toBeNull();
  expect(localMonsterDeployed).toBe(true);
  expect(second.events).toContainEqual(
    expect.objectContaining({ type: "battleFinished", outcome: "victory" }),
  );
  log.push(...second.commands);
  game = prepareHamlet(second.state, log, { handleDeaths: true, skillFallback: true });
  expect(game.dungeon?.questSummary).toMatchObject({
    questId: "quest:warrens:p001",
    xpPerHero: 1,
    awarded: true,
  });
  const saved = createCompactQuestSave({ ...start, seed }, log, game, sources);
  expect(saved.start.warrensLevelOneQuests).toBe(true);
  expect(loadQuestSave(JSON.parse(JSON.stringify(saved)), sources).game).toEqual(game);
});
