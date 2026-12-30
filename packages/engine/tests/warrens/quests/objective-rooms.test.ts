import { expect, it } from "vitest";
import { CURRENT_WARRENS_LEVEL_ONE_QUESTS } from "../../../../data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { expeditionRoomDeckWithoutSetAside } from "../../../src/shared/dungeon/expedition-room-catalog";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { createCompactQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { prepareHamlet } from "../../helpers/weald-face-the-threat-natural-prefix";

const packs = ["core", "warrens"] as const;
const sources = withWarrensQuestSources(coreQuestSources);
const commonStart = {
  seed: 1,
  mode: "radiant",
  contentPacks: [...packs],
  party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
  bossEdgeRooms: true,
  stygianRoomRules: "full",
} satisfies Omit<QuestStart, "questId">;

it("正式 Worm Squash 在三个 08 号目标房复用指定怪物并按击杀发 XP", () => {
  const questId = "quest:warrens:p004";
  const start = {
    ...commonStart,
    questId,
    initialQuestDrawMode: "hamlet-quest-draw:warrens-two",
  } as const;
  const initial = createCampaignQuest(
    start.seed,
    questId,
    start.mode,
    start.party,
    sources,
    packs,
    start.initialQuestDrawMode,
  );
  expect(initial.dungeon?.rooms).toHaveLength(8);
  expect(initial.dungeon?.rooms.filter((room) => room.kind === "objective")).toHaveLength(3);
  const threat: Command = { type: "establishImminentThreat" };
  const threatened = applyCommand(initial, threat);
  expect(threatened.events.some((event) => event.type === "commandRefused")).toBe(false);
  const objectiveRooms = new Set<string>();
  const component = "monster-deck:warrens:p016";
  let deployed: { state: GameState; commandCount: number } | undefined;
  const log: Command[] = [threat];
  const run = naturalQuest(start.seed, questId, true, sources, 4, {
    continueFrom: threatened.state,
    exitAfterObjectiveRooms: 3,
    survival: true,
    emergencyHeal: true,
    radiantScouting: true,
    observe(state, command) {
      log.push(command);
      const d = state.dungeon!;
      const room = d.rooms.find((entry) => entry.id === d.position);
      if (command.type !== "prepareDungeonMonsters" || room?.kind !== "objective") return;
      objectiveRooms.add(room.id);
      deployed ??= { state, commandCount: log.length };
      expect(d.roomCards?.active).toMatchObject({
        roomId: room.id,
        cardId: "room:warrens:08",
        tileId: "room_tile:warrens:08",
      });
      const active = d.monsterPool!.active!;
      expect(active.monsters[0]).toMatchObject({
        instanceId: component,
        cardId: "monster_large:warrens:p008",
        edge: "front",
        stance: "aggressive",
        stanceSlots: 2,
      });
      expect(active.monsters.reduce((slots, monster) => slots + monster.stanceSlots, 0)).toBe(4);
      expect(d.monsterPool?.remaining).not.toContain(component);
      expect(d.monsterPool?.discarded).not.toContain(component);
    },
  });
  expect(run.stopReason).toBeNull();
  expect(objectiveRooms.size).toBe(3);
  const d = run.state.dungeon!;
  expect(
    expeditionRoomDeckWithoutSetAside(d.roomCards!.cards, "warrens", d.setAsideRoomCardId),
  ).not.toContain("room:warrens:08");
  const returned = prepareHamlet(run.state, log, { handleDeaths: true, skillFallback: true });
  expect(returned.dungeon?.questSummary).toMatchObject({
    questId,
    largeCarrionEaterKills: 3,
    clearedRoomIds: [...objectiveRooms].sort(),
    xpPerHero: 3,
    awarded: true,
  });
  expect(returned.dungeon?.monsterPool?.remaining).not.toContain(component);
  for (const [state, commands] of [
    [deployed!.state, log.slice(0, deployed!.commandCount)],
    [returned, log],
  ] as const) {
    const save = createCompactQuestSave(start, commands, state, sources);
    expect(save.start.warrensLevelOneQuests).toBe(CURRENT_WARRENS_LEVEL_ONE_QUESTS);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
    expect(restored.game).toEqual(state);
    if (state === deployed!.state) {
      const pool = state.dungeon!.monsterPool!;
      const size = pool.active!.monsters.length;
      // 任务指定的食腐虫不消耗普通牌堆。跳过的非当地牌也算抽过。
      expect(restored.events[0]!.message).toMatch(new RegExp(`抽取 \\d+ 张，部署 ${size} 只守卫`));
      expect(restored.events[0]!.message).toContain("任务指定");
    }
  }
});

it("正式 Disarm Them 重用旁置 06 号房，只部署当地怪物并按清房发 XP", () => {
  const questId = "quest:warrens:p005";
  const start = {
    ...commonStart,
    questId,
    initialQuestDrawMode: "hamlet-quest-draw:warrens-two",
  } as const;
  const initial = createCoreDungeonQuest(
    start.seed,
    questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    packs,
    start.initialQuestDrawMode,
    undefined,
    undefined,
    "disarm-them",
  );
  expect(initial.dungeon?.rooms).toHaveLength(8);
  expect(initial.dungeon?.rooms.filter((room) => room.kind === "objective")).toHaveLength(3);
  const threat: Command = { type: "establishImminentThreat" };
  const threatened = applyCommand(initial, threat);
  expect(threatened.events.some((event) => event.type === "commandRefused")).toBe(false);
  const objectiveRooms = new Set<string>();
  const run = naturalQuest(start.seed, questId, true, sources, 4, {
    continueFrom: threatened.state,
    exitAfterObjectiveRooms: 2,
    survival: true,
    emergencyHeal: true,
    radiantScouting: true,
    observe(state, command) {
      const d = state.dungeon!;
      const room = d.rooms.find((room) => room.id === d.position);
      if (command.type !== "prepareDungeonMonsters" || room?.kind !== "objective") return;
      objectiveRooms.add(room.id);
      expect(d.roomCards?.active).toMatchObject({
        roomId: room.id,
        cardId: "room:warrens:06",
        tileId: "room_tile:warrens:06",
      });
      const monsters = d.monsterPool!.active!.monsters;
      expect(monsters).toHaveLength(4);
      expect(monsters.every((monster) => monster.cardId.includes(":warrens:"))).toBe(true);
      expect(d.monsterPool?.remaining).toHaveLength(42);
    },
  });
  expect(run.stopReason).toBeNull();
  expect(objectiveRooms.size).toBe(2);
  const log = [threat, ...run.commands];
  const returned = prepareHamlet(run.state, log, { handleDeaths: true, skillFallback: true });
  expect(returned.dungeon?.questSummary).toMatchObject({
    questId,
    clearedRoomIds: [...objectiveRooms].sort(),
    xpPerHero: 2,
    awarded: true,
  });
  expect(returned.dungeon?.roomCards?.discard).not.toContain("room:warrens:06");
  const save = createCompactQuestSave(start, log, returned, sources);
  expect(save.start.warrensLevelOneQuests).toBe("disarm-them");
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(returned);
});
