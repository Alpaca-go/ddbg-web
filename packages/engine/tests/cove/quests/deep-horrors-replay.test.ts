import { expect, it } from "vitest";
import { loadCoveQuestSources } from "../../../src/cove/quests/quest-sources";
import { applyCommand } from "../../../src/shared/core/command";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import {
  createQuestSave,
  createCompactQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";

it("实际击杀贯穿回放，旧档未结算时补计，已生成的摘要保持不变", () => {
  const sources = { ...coreQuestSources, cove: loadCoveQuestSources() };
  const packs = ["core", "cove"] as const;
  const start = {
    seed: 7,
    questId: "quest:cove:p003" as const,
    mode: "radiant" as const,
    party: naturalParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
    contentPacks: [...packs],
  };
  const base = createCampaignQuest(7, start.questId, start.mode, naturalParty, sources, packs);
  const run = naturalQuest(7, start.questId, true, sources, 4, {
    continueFrom: base,
    survival: true,
    handleDeaths: true,
    exitAfterBattles: 1,
  });
  expect(run.state.dungeon?.questSummary).toMatchObject({ ucaMajorKills: 1, xpPerHero: 1 });
  expect(run.commands.at(-1)?.type).toBe("summarizeDungeonQuest");
  const current = createQuestSave(start, run.commands, run.state, sources);
  expect(loadQuestSave(current, sources).game).toEqual(run.state);
  const old = JSON.parse(JSON.stringify(current));
  delete old.start.deepHorrorsRules;
  delete old.snapshot.dungeon.coveUcaMajorKills;
  delete old.snapshot.dungeon.questSummary.ucaMajorKills;
  const settled = loadQuestSave(old, sources);
  expect(settled.game.dungeon?.questSummary).toEqual(old.snapshot.dungeon.questSummary);
  const oldCompact = createCompactQuestSave(settled.start, settled.commands, settled.game, sources);
  expect(loadQuestSave(oldCompact, sources).game).toEqual(settled.game);
  const commands = run.commands.slice(0, -1);
  const before = commands.reduce((game, cmd) => applyCommand(game, cmd).state, base);
  const previous = JSON.parse(JSON.stringify(createQuestSave(start, commands, before, sources)));
  delete previous.start.deepHorrorsRules;
  delete previous.snapshot.dungeon.coveUcaMajorKills;
  const loaded = loadQuestSave(previous, sources);
  expect(loaded.game.dungeon?.coveUcaMajorKills).toBe(1);
  const next = applyCommand(loaded.game, { type: "summarizeDungeonQuest" }).state;
  expect(next).toEqual(run.state);
  const compact = createCompactQuestSave(loaded.start, run.commands, next, sources);
  expect(loadQuestSave(compact, sources).game).toEqual(next);
  previous.snapshot.dungeon.coveUcaMajorKills = 4;
  expect(() => loadQuestSave(previous, sources)).toThrow();
}, 60000);
