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
import { locationThreatPool } from "../../../src/core/bosses/location-threat-pool";
import { warrensBossThreatDescriptionCards } from "../../../src/warrens/bosses/boss-act-entry";
import { VVULF_I_SCRIPT_ID } from "../../../src/warrens/bosses/vvulf/vvulf-i-threat";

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

it("正式新战役可抽到三位 Warrens Boss，旧抽取命令保留牌池与骰序", () => {
  const contentPacks = ["core", "cove", "warrens"] as const;
  const legacy = {
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
  } as const;
  const formal = { ...legacy, warrensLevelOneBosses: true } as const;
  const complete = { ...formal, warrensVvulfI: true } as const;
  const localCards = warrensBossThreatDescriptionCards([]);
  const seen = new Set<string>();
  let seenVvulf = false;
  for (let seed = 0; seed < 32 && (seen.size < localCards.length || !seenVvulf); seed++) {
    const setup = {
      ...start,
      seed,
      contentPacks: [...contentPacks],
      warrensLevelOneQuests: "worm-squash" as const,
    };
    const game = createCoreDungeonQuest(
      seed,
      setup.questId,
      setup.mode,
      setup.party,
      sources,
      true,
      "full",
      contentPacks,
      undefined,
      undefined,
      undefined,
      setup.warrensLevelOneQuests,
    );
    const old = applyCommand(game, legacy).state;
    const oldPool = locationThreatPool({ contentPacks: ["core", "cove"] }, 1);
    expect(oldPool).toContain(old.dungeon?.imminentThreatDescriptionCardId);
    expect(old.dungeon?.cursor).toBe(game.dungeon!.cursor + oldPool.length - 1);
    const next = applyCommand(game, formal).state;
    expect(next.dungeon?.cursor).toBe(old.dungeon!.cursor + localCards.length);
    expect(next.dungeon?.activeBossThreatScriptId).not.toBe(VVULF_I_SCRIPT_ID);
    const completeDraw = applyCommand(game, complete).state;
    expect(completeDraw.dungeon?.cursor).toBe(next.dungeon!.cursor + 1);
    if (!seenVvulf && completeDraw.dungeon?.activeBossThreatScriptId === VVULF_I_SCRIPT_ID) {
      const save = createCompactQuestSave(setup, [complete], completeDraw, sources);
      expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(completeDraw);
      seenVvulf = true;
    }
    const card = next.dungeon!.imminentThreatDescriptionCardId!;
    if (!localCards.includes(card) || seen.has(card)) continue;
    seen.add(card);
    expect(next.dungeon?.activeBossThreatScriptId).toMatch(/^boss:warrens:.*:1$/);
    for (const [command, state] of [
      [legacy, old],
      [formal, next],
    ] as const) {
      const save = createCompactQuestSave(setup, [command], state, sources);
      expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(state);
    }
  }
  expect(seen).toEqual(new Set(localCards));
  expect(seenVvulf).toBe(true);
});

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
  const roomCards = game.dungeon!.roomCards!;
  const oldRoomCards = {
    ...roomCards,
    cards: roomCards.cards.map((card) => {
      if (card.location !== "warrens" || !("reviewedEffect" in card) || !card.reviewedEffect)
        return card;
      const { reviewedEffect, ...rest } = card;
      return {
        ...rest,
        verifiedEffect: {
          ...reviewedEffect,
          runtimeReady: false,
          effectAreaBinding: "partial",
        },
      };
    }),
  };
  expect(oldRoomCards.cards).not.toEqual(roomCards.cards);
  const oldDungeon = { ...game.dungeon!, roomCards: oldRoomCards };
  expect(
    loadQuestSave({ ...save, snapshot: { ...game, dungeon: oldDungeon } }, sources).game,
  ).toEqual(game);
  const invalidSnapshot = { ...game, dungeon: { ...oldDungeon, cursor: oldDungeon.cursor + 1 } };
  expect(() => loadQuestSave({ ...save, snapshot: invalidSnapshot }, sources)).toThrow(
    "存档快照与回放不一致",
  );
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
