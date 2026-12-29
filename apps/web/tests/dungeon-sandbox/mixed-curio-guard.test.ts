import { expect, it } from "vitest";
import "./web-catalogs";
import {
  applyCommand,
  createCampaignQuest,
  createCompactQuestSave,
  loadQuestSave,
  type Command,
  type QuestStart,
} from "@ddbg/engine";
import { CURRENT_WARRENS_LEVEL_ONE_QUESTS } from "../../../../packages/data/src/shared/quests/basic-quests";
import { naturalParty } from "../../../../packages/engine/tests/helpers/natural-quest";
import { settleCampaignChoices } from "../../../../packages/engine/tests/helpers/campaign-choices";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";

it.each([
  {
    seed: 8,
    id: "quest:cove:p002",
    draw: "hamlet-quest-draw:cove-two",
    to: "G",
    count: 48,
    guard: undefined,
  },
  {
    seed: 1,
    id: "quest:p005",
    draw: "hamlet-quest-draw:ruins-two",
    to: "F",
    count: 43,
    guard: "monster-deck:p049",
  },
] as const)(
  "四包混合首趟 $id 的奇物房按任务抽怪，既不重复实例也不混用守卫等级",
  ({ seed, id, draw, to, count, guard }) => {
    const packs = ["core", "weald", "cove", "warrens"] as const;
    const start: QuestStart = {
      seed,
      questId: id,
      mode: "radiant",
      contentPacks: [...packs],
      party: naturalParty,
      initialQuestDrawMode: draw,
      bossEdgeRooms: true,
      wealdHigherQuestOffers: "tasks-v1",
      warrensLevelOneQuests: CURRENT_WARRENS_LEVEL_ONE_QUESTS,
      warrensGameplayRules: true,
    };
    let game = createCampaignQuest(
      seed,
      id,
      "radiant",
      naturalParty,
      taskSources,
      packs,
      draw,
      "tasks-v1",
    );
    const commands: Command[] = [];
    const step = (input: Command) => {
      const c = campaignCommand(game, input);
      const result = applyCommand(game, c);
      expect(result.events.find((e) => e.type === "commandRefused")).toBeUndefined();
      commands.push(c);
      game = result.state;
    };
    step({
      type: "establishImminentThreat",
      locationSources: true,
      locationBosses: true,
      pounderDungeonThreats: true,
      pounderHamletThreats: true,
      pounderBossBattles: true,
      shriekerBossBattles: true,
      wealdHigherBosses: true,
      warrensLevelOneBosses: true,
      warrensVvulfI: true,
    });
    step({ type: "rollDungeonProvisions" });
    settleCampaignChoices(() => game, step);
    step({ type: "beginDungeonExploration" });
    step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: to });
    step({ type: "rollDungeonExploration" });
    settleCampaignChoices(() => game, step);
    const cursor = game.dungeon!.cursor;
    step({ type: "resolveDungeonRoom" });
    expect(game.dungeon!.cursor).toBe(cursor);
    step({ type: "prepareDungeonBattle" });
    step({ type: "prepareDungeonMonsters" });
    const d = game.dungeon!,
      pool = d.monsterPool!;
    const ids = [
      ...pool.remaining!,
      ...pool.discarded,
      ...pool.active!.monsters.map((m) => m.instanceId),
    ];
    expect(ids).toHaveLength(count);
    expect(new Set(ids).size).toBe(count);
    expect(d.curioRoom?.guardInstanceId).toBe(guard);
    expect(pool.active!.monsters.reduce((n, m) => n + m.stanceSlots, 0)).toBe(4);
    step({ type: "startDungeonBattle" });
    const file = createCompactQuestSave(start, commands, game, taskSources);
    expect(loadQuestSave(JSON.parse(JSON.stringify(file)), taskSources).game).toEqual(game);
  },
);
