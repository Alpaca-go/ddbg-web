import { expect, it } from "vitest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { distance } from "../../../src/shared/battle/battle";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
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

it("巢穴首个宝箱获得 II 级饰品，选择交还并在回村时发放 XP", () => {
  const start = {
    seed: 3,
    questId,
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: ["core", "warrens"],
    bossEdgeRooms: true,
    stygianRoomRules: "full",
  } satisfies QuestStart;
  const initial = createCoreDungeonQuest(
    start.seed,
    questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    start.contentPacks,
  );
  expect(initial.dungeon?.rooms).toHaveLength(8);
  expect(initial.dungeon?.rooms.filter((room) => room.kind === "lair")).toHaveLength(3);
  let chest: { game: GameState; commandCount: number } | undefined;
  let commandCount = 0;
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
  const log = [...run.commands];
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
  expect(loadQuestSave(JSON.parse(JSON.stringify(final)), sources).game).toEqual(state);
});
