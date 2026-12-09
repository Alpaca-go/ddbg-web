import { expect, it } from "vitest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { CURRENT_WARRENS_LEVEL_ONE_QUESTS } from "../../../../data/src/shared/quests/basic-quests";
import { distance } from "../../../src/shared/battle/battle";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { drawInitialQuestOffers } from "../../../src/shared/hamlet/initial-quest-draw";
import { createCompactQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { prepareHamlet } from "../../helpers/weald-face-the-threat-natural-prefix";

const sources = withWarrensQuestSources(coreQuestSources);
const questId = "quest:warrens:p003";

function approachChest(state: GameState): Command | undefined {
  const { battle, dungeon } = state;
  const turn = battle?.encounter?.turn;
  if (
    !battle ||
    !dungeon ||
    turn?.type !== "hero" ||
    dungeon.familyTrinketsByLair?.[dungeon.position] ||
    dungeon.rooms.find((room) => room.id === dungeon.position)?.kind !== "lair"
  )
    return undefined;
  const actor = battle.entities.find((entity) => entity.id === turn.actorId)!;
  const chests = battle.loot?.placed ?? [];
  if (chests.some((token) => token.areaId === actor.areaId))
    return { type: "interactLoot", actorId: actor.id };
  const nearest = (areaId: string) =>
    Math.min(...chests.map((token) => distance(battle.areas, areaId, token.areaId) ?? Infinity));
  const current = nearest(actor.areaId);
  for (const next of battle.areas.find((area) => area.id === actor.areaId)!.adjacent) {
    if (nearest(next) >= current) continue;
    const move = { type: "moveHero", actorId: actor.id, path: [next] } as const;
    if (!applyCommand(state, move).events.some((event) => event.type === "commandRefused"))
      return move;
  }
  return undefined;
}

type Route = "单任务" | "首趟" | "村庄";

function embark(seed: number, route: Route) {
  const contentPacks = ["core", "warrens"] as const;
  const warrensDraw = "hamlet-quest-draw:warrens-two";
  const initialQuestDrawMode =
    route === "村庄" ? "hamlet-quest-draw:ruins-two" : route === "首趟" ? warrensDraw : undefined;
  const start: QuestStart = {
    seed,
    questId:
      route === "村庄"
        ? drawInitialQuestOffers(
            seed,
            contentPacks,
            "hamlet-quest-draw:ruins-two",
            CURRENT_WARRENS_LEVEL_ONE_QUESTS,
          ).offers[0]!
        : questId,
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...contentPacks],
    initialQuestDrawMode,
    bossEdgeRooms: true,
    stygianRoomRules: "full",
  };
  const log: Command[] = [];
  let initial =
    route === "单任务"
      ? createCoreDungeonQuest(
          seed,
          questId,
          start.mode,
          start.party,
          sources,
          true,
          "full",
          contentPacks,
        )
      : createCampaignQuest(
          seed,
          start.questId,
          start.mode,
          start.party,
          sources,
          contentPacks,
          initialQuestDrawMode,
        );
  const step = (command: Command) => {
    const result = applyCommand(initial, command);
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    log.push(command);
    initial = result.state;
  };
  const choose = (optionId: string) =>
    step({ type: "resolveChoice", choiceId: initial.dungeon!.pending!.id, optionId });

  if (route !== "单任务") step({ type: "establishImminentThreat" });
  if (route === "村庄") {
    step({ type: "rollDungeonProvisions" });
    while (initial.dungeon?.pending) choose(initial.dungeon.pending.options[0]!.id);
    step({ type: "leaveDungeon" });
    choose("agree");
    step({ type: "summarizeDungeonQuest" });
    initial = prepareHamlet(initial, log, { handleDeaths: true, skillFallback: true });
    expect(initial.dungeon?.completedRegularQuests).toEqual([
      { questId: start.questId, campaignLevel: 1 },
    ]);
    step({ type: "offerNextQuest" });
    choose(warrensDraw);
    choose(questId);
  }
  return { start, initial, log };
}

it.each([
  { route: "单任务", seed: 3 },
  { route: "首趟", seed: 1 },
  { route: "村庄", seed: 1 },
] as const)("$route 出征从巢穴首箱取得 II 级饰品并交还", ({ route, seed }) => {
  const { start, initial, log } = embark(seed, route);
  expect(initial.dungeon?.rooms).toHaveLength(8);
  expect(initial.dungeon?.rooms.filter((room) => room.kind === "lair")).toHaveLength(3);
  expect(initial.dungeon?.monsterPool?.warrensSourceVersion).toBe(
    route === "单任务" ? undefined : "mixed-v1",
  );
  let chest: { game: GameState; commandCount: number } | undefined;
  let commandCount = log.length;
  const run = naturalQuest(start.seed, questId, true, sources, 4, {
    continueFrom: initial,
    survival: true,
    emergencyHeal: true,
    radiantScouting: true,
    heroAction: approachChest,
    observe(game, command) {
      commandCount++;
      if (command.type === "interactLoot" && game.battle?.pending?.type === "trinketReward")
        chest = { game, commandCount };
    },
  });
  expect(run.stopReason).toBeNull();
  expect(run.commands.some((command) => command.type === "interactLoot")).toBe(true);
  let state = run.state;
  log.push(...run.commands);
  const pending = state.dungeon!.pending!;
  const [cardId] = Object.values(state.dungeon!.familyTrinketsByLair ?? {});
  expect(chest).toBeDefined();
  expect(chest!.game.battle?.trinkets?.incoming?.cardId).toBe(cardId);
  expect(chest!.game.battle?.trinkets?.cards.find((card) => card.id === cardId)?.level).toBe(2);
  const chestSave = createCompactQuestSave(
    start,
    log.slice(0, chest!.commandCount),
    chest!.game,
    sources,
  );
  expect(loadQuestSave(JSON.parse(JSON.stringify(chestSave)), sources).game).toEqual(chest!.game);
  expect(pending).not.toBeNull();
  expect(pending.options.map((option) => option.id)).toEqual([cardId, "done"]);
  const saved = createCompactQuestSave(start, log, state, sources);
  state = loadQuestSave(JSON.parse(JSON.stringify(saved)), sources).game;
  const kept = applyCommand(state, {
    type: "resolveChoice",
    choiceId: pending.id,
    optionId: "done",
  });
  expect(kept.state.dungeon!.questSummary).toMatchObject({ returnedTrinketIds: [], xpPerHero: 0 });
  expect(kept.state.dungeon!.trinkets!.held.some((item) => item.cardId === cardId)).toBe(true);

  const returned = applyCommand(state, {
    type: "resolveChoice",
    choiceId: pending.id,
    optionId: cardId!,
  });
  expect(returned.state.dungeon!.questSummary).toMatchObject({
    returnedTrinketIds: [cardId],
    xpPerHero: 1,
    stagecoachXp: 1,
    awarded: false,
  });
  expect(returned.state.dungeon!.trinkets!.held.some((item) => item.cardId === cardId)).toBe(false);
  expect(returned.state.dungeon!.trinkets!.inactive?.find((p) => p.level === 2)?.discard).toContain(
    cardId,
  );
  log.push({ type: "resolveChoice", choiceId: pending.id, optionId: cardId! });
  state = prepareHamlet(returned.state, log, { handleDeaths: true, skillFallback: true });
  expect(state.dungeon?.questSummary).toMatchObject({ xpPerHero: 1, awarded: true });
  const final = createCompactQuestSave(start, log, state, sources);
  expect(final.start.warrensLevelOneQuests).toBe(
    route === "单任务" ? undefined : CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  );
  expect(loadQuestSave(JSON.parse(JSON.stringify(final)), sources).game).toEqual(state);
  if (route === "村庄") {
    expect(state.dungeon?.completedRegularQuests).toEqual([
      { questId: start.questId, campaignLevel: 1 },
      { questId, campaignLevel: 1 },
    ]);
    expect(
      applyCommand(state, { type: "offerNextQuest" }).pendingChoice?.options.map((o) => o.id),
    ).toEqual(["quest:p019"]);
  }
});
