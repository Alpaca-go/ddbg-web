import { expect, it } from "vitest";
import { CURRENT_WARRENS_LEVEL_ONE_QUESTS } from "../../../../data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command } from "../../../src/shared/core/command";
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

it("Worm Squash 匹配八槽地图并旁置 08 号房，等待指定怪物部署", () => {
  const questId = "quest:warrens:p004";
  const start = { ...commonStart, questId };
  const initial = createCoreDungeonQuest(
    start.seed,
    questId,
    start.mode,
    start.party,
    sources,
    true,
    "full",
    packs,
  );
  expect(initial.dungeon?.rooms).toHaveLength(8);
  expect(initial.dungeon?.rooms.filter((room) => room.kind === "objective")).toHaveLength(3);
  const run = naturalQuest(start.seed, questId, true, sources, 4, { continueFrom: initial });
  expect(run.stopReason).toMatch(/^prepareDungeonMonsters: Worm Squash.*Large Carrion Eater/);
  const d = run.state.dungeon!;
  expect(d.roomCards?.active).toMatchObject({
    roomId: d.position,
    cardId: "room:warrens:08",
    tileId: "room_tile:warrens:08",
  });
  expect(d.monsterPool?.active).toBeNull();
  expect(
    expeditionRoomDeckWithoutSetAside(d.roomCards!.cards, "warrens", d.setAsideRoomCardId),
  ).not.toContain("room:warrens:08");
  const save = createCompactQuestSave(start, run.commands, run.state, sources);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(run.state);
});

it("正式 Disarm Them 重用旁置 06 号房，只部署当地怪物并按清房发 XP", () => {
  const questId = "quest:warrens:p005";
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
  expect(save.start.warrensLevelOneQuests).toBe(CURRENT_WARRENS_LEVEL_ONE_QUESTS);
  expect(loadQuestSave(JSON.parse(JSON.stringify(save)), sources).game).toEqual(returned);
});
