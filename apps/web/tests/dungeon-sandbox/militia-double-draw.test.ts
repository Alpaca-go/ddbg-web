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
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { campaignCommand } from "../../src/dungeon-sandbox/campaign-command";

// 四个真实开局在首次合法回村时恰好抽到训练卡与不同天数的另一张事件。
const samples = [
  [94, "quest:cove:p004", 1],
  [40, "quest:cove:p002", 2],
  [196, "quest:cove:p001", 3],
  [509, "quest:cove:p004", 4],
] as const;

for (const [seed, questId, days] of samples) {
  it(`Shambler I 种子 ${seed}，民兵训练与 ${days} 天事件双抽、重载和结算`, () => {
    const contentPacks = ["core", "cove"] as const;
    const mode = "standard",
      initialQuestDrawMode = "hamlet-quest-draw:cove-two";
    const start: QuestStart = {
      seed,
      questId,
      mode,
      initialQuestDrawMode,
      contentPacks: [...contentPacks],
      party: naturalParty,
      bossEdgeRooms: true,
    };
    let game = createCampaignQuest(
      seed,
      questId,
      mode,
      naturalParty,
      taskSources,
      contentPacks,
      initialQuestDrawMode,
    );
    const log: Command[] = [];
    const step = (command: Command) => {
      const cmd = campaignCommand(game, command);
      const r = applyCommand(game, cmd);
      expect(r.events.filter((e) => e.type === "commandRefused")).toEqual([]);
      log.push(cmd);
      game = r.state;
    };
    const choose = (optionId: string) =>
      step({ type: "resolveChoice", choiceId: game.dungeon!.pending!.id, optionId });
    const resume = () => {
      const save = createCompactQuestSave(start, log, game, taskSources);
      game = loadQuestSave(save, taskSources).game;
    };
    const checkDays = (count: number) => {
      const h = game.dungeon!.hamlet!;
      expect(h.preparationDays).toBe(count);
      expect(h.phase).toBe(count ? "awaitingCaretaker" : "preparationComplete");
      expect(h.active).toBeNull();
      expect(h.deck).toHaveLength(16);
      expect(new Set(h.deck).size).toBe(16);
      resume();
    };
    step({ type: "establishImminentThreat", locationBosses: true, locationSources: true });
    expect(game.dungeon?.activeBossThreatScriptId).toBe("boss:cove:shambler:1");
    step({ type: "rollDungeonProvisions" });
    const pendingProvisions = () => game.dungeon!.pending;
    while (pendingProvisions()) choose("food");
    step({ type: "leaveDungeon" });
    choose("agree");
    step({ type: "summarizeDungeonQuest" });
    step({ type: "beginReturnToHamlet" });
    step({ type: "finishReturnToHamlet" });
    const before = game.dungeon!.heroes.map((h) => h.skillIds);
    step({ type: "drawHamletEvent" });
    resume();
    if (days === 4) {
      expect(game.dungeon!.hamlet!.last).toBe("hamlet_event:p003");
      expect(game.dungeon!.heroes.map((h) => h.skillIds)).toEqual(before);
      checkDays(3);
      return;
    }
    if (days === 3) {
      const saved = createQuestSave(start, log, game, taskSources);
      expect(game.dungeon!.pending?.options.map((o) => o.id)).toEqual([
        "hamlet_event:p016",
        "hamlet_event:p011",
      ]);
      choose("hamlet_event:p011");
      expect(game.dungeon!.hamlet?.last).toBe("hamlet_event:p011");
      checkDays(3);
      game = loadQuestSave(saved, taskSources).game;
      log.pop();
      choose("hamlet_event:p016");
    }
    const saved = createQuestSave(start, log, game, taskSources);
    const pending = game.dungeon!.pending!;
    expect(pending.options.map((o) => o.id)).toEqual(["train", "decline"]);
    expect(pending.options[1]!.label).toContain(days + "天");
    choose("decline");
    expect(game.dungeon!.heroes.map((h) => h.skillIds)).toEqual(before);
    checkDays(days);
    game = loadQuestSave(saved, taskSources).game;
    log.pop();
    choose("train");
    const trained = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const p = game.dungeon!.pending!;
      trained.add(p.actorId!);
      expect(p.options.every((o) => o.id.startsWith("upgrade:"))).toBe(true);
      choose(p.options[0]!.id);
      if (i === 1) resume();
    }
    expect(trained.size).toBe(4);
    checkDays(0);
    expect(
      applyCommand(game, { type: "resolveChoice", choiceId: pending.id, optionId: "decline" })
        .state,
    ).toBe(game);
  });
}
