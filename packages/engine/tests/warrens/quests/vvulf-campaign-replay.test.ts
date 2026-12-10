import { expect, it } from "vitest";
import {
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  type BasicQuestId,
} from "../../../../data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command } from "../../../src/shared/core/command";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { drawInitialQuestOffers } from "../../../src/shared/hamlet/initial-quest-draw";
import { createCompactQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { VVULF_I_SCRIPT_ID } from "../../../src/warrens/bosses/vvulf/vvulf-i-threat";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE } from "../../helpers/weald-face-the-threat-natural-seed-scan";

const packs = ["core", "warrens"] as const;
const sources = withWarrensQuestSources(coreQuestSources);
const version = CURRENT_WARRENS_LEVEL_ONE_QUESTS;
const drawMode = "hamlet-quest-draw:split-ruins-warrens";
const preferred = ["quest:p019", "quest:warrens:p001", "quest:warrens:p002", "quest:warrens:p005"];
const pick = (offers: readonly string[]) =>
  (preferred.find((id) => offers.includes(id)) ??
    offers.find((id) => id !== "quest:warrens:p003") ??
    offers[0]!) as BasicQuestId;

it("公开命令完成两趟普通出征、击败 Vvulf 并进入 II 幕，完整日志可重放", () => {
  const seed = 13;
  const start: QuestStart = {
    seed,
    questId: pick(drawInitialQuestOffers(seed, packs, drawMode, version).offers),
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    initialQuestDrawMode: drawMode,
    warrensLevelOneQuests: version,
    bossEdgeRooms: true,
    stygianRoomRules: "full",
  };
  let game = createCampaignQuest(
    seed,
    start.questId,
    start.mode,
    start.party,
    sources,
    packs,
    drawMode,
  );
  const log: Command[] = [];
  const reload = () => {
    const save = createCompactQuestSave(start, log, game, sources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
    expect(restored.game).toEqual(game);
    expect(restored.commands).toEqual(log);
    game = restored.game;
  };
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    const refused = result.events.find(({ type }) => type === "commandRefused");
    if (refused) throw new Error(`${command.type}: ${refused.message}`);
    log.push(command);
    game = result.state;
  };
  const embark = () => {
    game = normalizeSkillSlots(game, log);
    step({ type: "offerNextQuest" });
    const draw = game.dungeon!.pending!;
    if (draw.id.startsWith("hamlet-quest-draw:")) {
      const option = draw.options.find(({ id }) => id === drawMode) ?? draw.options[0]!;
      step({ type: "resolveChoice", choiceId: draw.id, optionId: option.id });
    }
    const offer = game.dungeon!.pending!;
    step({
      type: "resolveChoice",
      choiceId: offer.id,
      optionId: pick(offer.options.map(({ id }) => id)),
      bossEdgeRooms: true,
    });
  };
  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    warrensLevelOneBosses: true,
    warrensVvulfI: true,
    chainCrowding: true,
  });
  expect(game.dungeon?.activeBossThreatScriptId).toBe(VVULF_I_SCRIPT_ID);
  for (let trip = 0; trip < 3; trip++) {
    const questId = game.dungeon!.questDistribution!.questId as BasicQuestId;
    if (trip === 2) {
      expect(questId).toBe("quest:p019");
      expect(game.dungeon?.bossExpeditionRegion).toBe("warrens");
      reload();
    }
    const run = naturalQuest(seed, questId, true, sources, 4, {
      continueFrom: game,
      survival: true,
      emergencyHeal: true,
      handleDeaths: true,
      preferStagecoachRevival: true,
      radiantScouting: true,
      restThreshold: 4,
      heroAction: useCombatProvisions,
      allTrinkets: true,
      ...(trip < 2 && questId !== "quest:p003" ? { exitAfterBattles: 1 } : {}),
    });
    if (run.stopReason || run.state.dungeon?.campaignFailure)
      throw new Error(
        `${trip + 1}/${questId}: ${run.stopReason ?? run.state.dungeon?.campaignFailure}`,
      );
    log.push(...run.commands);
    game = prepareHamlet(run.state, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
    if (trip < 2) embark();
  }
  expect(game.dungeon).toMatchObject({
    bossQuestVictory: true,
    defeatedWarrensBossIdentities: ["brigandVvulf"],
    questSummary: { xpPerHero: 3, awarded: true },
    hamletReturn: { phase: "complete" },
  });
  reload();
  step({ type: "advanceRuinsAct" });
  game = prepareHamletDay(game, log, WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE);
  embark();
  expect(game.dungeon).toMatchObject({
    phase: "awaitingProvisions",
    campaignLevel: 2,
    defeatedWarrensBossIdentities: ["brigandVvulf"],
    monsterPool: { location: "ruins" },
  });
  const completed = game.dungeon?.completedRegularQuests;
  expect(completed).toHaveLength(2);
  expect(completed).toContainEqual(
    expect.objectContaining({
      questId: expect.stringMatching(/^quest:warrens:/),
      campaignLevel: 1,
    }),
  );
  reload();
}, 60_000);
