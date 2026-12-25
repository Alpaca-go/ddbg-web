import { expect, it } from "vitest";
import type { BasicQuestId } from "../../../../data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { loadCoveQuestSources } from "../../../src/cove/quests/quest-sources";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCampaignQuest } from "../../../src/shared/hamlet/campaign-entry";
import { drawInitialQuestOffers } from "../../../src/shared/hamlet/initial-quest-draw";
import {
  createCompactQuestSave,
  createQuestSave,
  loadQuestSave,
} from "../../../src/shared/quest/quest-save";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE } from "../../helpers/weald-face-the-threat-natural-seed-scan";

const packs = ["core", "cove"] as const;
const drawMode = "hamlet-quest-draw:cove-two";
const sources = { ...coreQuestSources, cove: loadCoveQuestSources() };
const questOrder = [
  "quest:p019",
  "quest:cove:p003",
  "quest:cove:p002",
  "quest:cove:p004",
  "quest:cove:p008",
  "quest:cove:p009",
  "quest:cove:p007",
  "quest:cove:p006",
  "quest:cove:p010",
] as const;

function pickQuest(offers: readonly string[]) {
  return questOrder.find((id) => offers.includes(id)) ?? (offers[0]! as BasicQuestId);
}

it("Cove 同一命令日志击败 Drowned Crew I，读档后正式部署 Siren II", () => {
  const seed = 98;
  const start: QuestStart = {
    seed,
    questId: pickQuest(drawInitialQuestOffers(seed, packs, drawMode).offers),
    mode: "radiant",
    party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
    contentPacks: [...packs],
    initialQuestDrawMode: drawMode,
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
  const commands: Command[] = [];
  const hamlet = WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE;
  const step = (command: Command) => {
    const result = applyCommand(game, command);
    expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
    commands.push(command);
    game = result.state;
  };
  const reload = (state: GameState, log: readonly Command[]) => {
    const save = createQuestSave(start, log, state, sources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
    expect(restored.game).toEqual(state);
    expect(restored.commands).toEqual(log);
    return restored.game;
  };
  const embark = () => {
    game = normalizeSkillSlots(game, commands);
    step({ type: "offerNextQuest" });
    const pending = game.dungeon!.pending!;
    if (pending.id.startsWith("hamlet-quest-draw:"))
      step({ type: "resolveChoice", choiceId: pending.id, optionId: drawMode });
    const offer = game.dungeon!.pending!;
    step({
      type: "resolveChoice",
      choiceId: offer.id,
      optionId: pickQuest(offer.options.map((option) => option.id)),
      bossEdgeRooms: true,
    });
  };

  step({
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    chainCrowding: true,
  });
  expect(game.dungeon?.activeBossThreatScriptId).toBe("boss:cove:drowned-crew:1");
  for (const level of [1, 2]) {
    for (let trip = 1; trip <= 3; trip++) {
      const quest = game.dungeon!.questDistribution!.questId as BasicQuestId;
      const finalTrip = level === 2 && trip === 3;
      let deployment: { state: GameState; commands: number } | undefined;
      let tripCommands = 0;
      const run = naturalQuest(seed, quest, true, sources, 4, {
        continueFrom: game,
        survival: true,
        emergencyHeal: true,
        handleDeaths: true,
        preferStagecoachRevival: true,
        radiantScouting: true,
        restThreshold: 5,
        heroAction: useCombatProvisions,
        coveShanties: "stance-tie",
        allTrinkets: true,
        ...(trip < 3 ? { exitAfterBattles: 1 } : {}),
        ...(finalTrip
          ? {
              observe(state: GameState, command: Command) {
                tripCommands++;
                if (command.type === "deploySiren") deployment = { state, commands: tripCommands };
              },
            }
          : {}),
      });
      if (finalTrip) {
        if (!deployment) {
          expect(run.stopReason).toBeNull();
          expect(run.state.dungeon).toMatchObject({
            campaignLevel: 2,
            activeBossThreatScriptId: "boss:cove:shambler:2",
            defeatedCoveBossIdentities: ["drownedCrew"],
            phase: "awaitingReplacement",
            campaignFailure: "noWaitingHeroes",
          });
          const log = [...commands, ...run.commands];
          const restored = reload(run.state, log);
          const compact = createCompactQuestSave(start, log, run.state, sources);
          const resumed = loadQuestSave(JSON.parse(JSON.stringify(compact)), sources);
          expect(resumed.commands).toEqual(log);
          expect(resumed.game).toEqual(restored);
          return;
        }
        const log = [...commands, ...run.commands.slice(0, deployment!.commands)];
        expect(log).toContainEqual(
          expect.objectContaining({
            type: "resolveChoice",
            choiceId: expect.stringMatching(/^siren-blank-reroll:\d+:[^:]+:\d+$/),
            optionId: "reroll",
          }),
        );
        const restored = reload(deployment!.state, log);
        const compact = createCompactQuestSave(start, log, deployment!.state, sources);
        const resumed = loadQuestSave(JSON.parse(JSON.stringify(compact)), sources);
        expect(resumed.commands).toEqual(log);
        expect(resumed.game).toEqual(restored);
        expect(restored.dungeon).toMatchObject({
          campaignLevel: 2,
          activeBossThreatScriptId: "boss:cove:siren:2",
          defeatedCoveBossIdentities: ["drownedCrew"],
        });
        expect(restored.battle?.entities).toContainEqual(
          expect.objectContaining({ id: "boss:siren:2", dead: false }),
        );
        return;
      }
      expect(run.stopReason).toBeNull();
      commands.push(...run.commands);
      game = prepareHamlet(run.state, commands, hamlet);
      if (trip < 3) embark();
    }
    expect(game.dungeon?.bossQuestVictory).toBe(true);
    step({ type: "advanceRuinsAct" });
    game = reload(game, commands);
    expect(game.dungeon?.campaignLevel).toBe(2);
    game = prepareHamletDay(game, commands, hamlet);
    embark();
  }
}, 60_000);
