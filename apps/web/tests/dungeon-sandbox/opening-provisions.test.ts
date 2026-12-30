import { expect, it } from "vitest";
import "./web-catalogs";
import {
  applyCommand,
  createCampaignQuest,
  createCompactQuestSave,
  createQuestSave,
  loadQuestSave,
  type Command,
  type QuestStart,
} from "@ddbg/engine";
import { naturalParty } from "../../../../packages/engine/tests/helpers/natural-quest";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { savedCommandSchema } from "../../../../packages/data/src/shared/quest-save";

const packs = ["core", "cove"] as const;
const draw = "hamlet-quest-draw:cove-two";
it.each([false, true])(
  "净化异界印记首趟开局遵循掷骰时登记的改面窗口，改面与否均可严格读回（新命令 %s）",
  (current) => {
    const start: QuestStart = {
      seed: 1,
      mode: "radiant",
      questId: "quest:cove:p005",
      contentPacks: [...packs],
      bossEdgeRooms: true,
      party: naturalParty,
      initialQuestDrawMode: draw,
    };
    let game = createCampaignQuest(
      1,
      start.questId,
      "radiant",
      naturalParty,
      taskSources,
      packs,
      draw,
    );
    const commands: Command[] = [];
    const send = (command: Command) => {
      const record = campaignCommand(game, command);
      const use: Command =
        !current && record.type === "rollDungeonProvisions"
          ? {
              type: "rollDungeonProvisions",
              allTrinkets: true,
              chainCrowding: true,
              inventoryOverflow: true,
            }
          : record;
      const result = applyCommand(game, use);
      expect(result.events.some((e) => e.type === "commandRefused")).toBe(false);
      game = result.state;
      commands.push(use);
    };
    const roundTrip = () => {
      for (const save of [
        createCompactQuestSave(start, commands, game, taskSources),
        createQuestSave(start, commands, game, taskSources),
      ]) {
        const loaded = loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
        expect(loaded.commands).toEqual(commands);
        expect(loaded.game.dungeon?.pending).toEqual(game.dungeon!.pending);
        expect(loaded.journal.quests).toHaveLength(0);
        game = loaded.game;
      }
    };
    send({ type: "establishImminentThreat", locationBosses: true, locationSources: true });
    send({ type: "rollDungeonProvisions" });
    if (current) expect(commands.at(-1)).toMatchObject({ covePurifyProvisionFlip: true });
    roundTrip();
    for (
      let i = 0;
      i < 8 && game.dungeon!.pending?.id.startsWith("dungeon-starting-provisions:");
      i++
    ) {
      send({ type: "resolveChoice", choiceId: game.dungeon!.pending.id, optionId: "food" });
    }
    if (current) {
      const d = game.dungeon!;
      expect(d.pending?.id).toMatch(/^cove-provision-flip:/);
      const food = d.explorationSetup!.provisions.find((item) => item.face === "food")!;
      send({ type: "resolveChoice", choiceId: d.pending!.id, optionId: "flip:" + food.id });
      expect(game.dungeon!.explorationSetup!.provisions).toContainEqual({
        id: food.id,
        face: "potion",
      });
      expect(game.dungeon!.cursor).toBe(d.cursor);
      roundTrip();
      send({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId: "done" });
    }
    expect(game.dungeon!.phase).toBe("ready");
    roundTrip();
  },
  60000,
);

it("开局改药水不能挪用到别的任务，也不接受无效的版本值", () => {
  const game = createCampaignQuest(
    1,
    "quest:cove:p003",
    "standard",
    naturalParty,
    taskSources,
    packs,
    draw,
  );
  const command = { type: "rollDungeonProvisions", covePurifyProvisionFlip: true } as const;
  expect(savedCommandSchema.safeParse({ ...command, covePurifyProvisionFlip: false }).success).toBe(
    false,
  );
  expect(applyCommand(game, command).events).toContainEqual(
    expect.objectContaining({ type: "commandRefused" }),
  );
  expect(campaignCommand(game, { type: "rollDungeonProvisions" })).not.toHaveProperty(
    "covePurifyProvisionFlip",
  );
});
