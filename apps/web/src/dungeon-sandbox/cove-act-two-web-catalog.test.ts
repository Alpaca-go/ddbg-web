import { expect, it, vi } from "vitest";
const { catalog } = vi.hoisted(() => ({
  catalog: async (id: string) => {
    const { battleDataPlugin } = await import("../../battle-data-plugin");
    const load = battleDataPlugin().load as (id: string) => string;
    return JSON.parse(load(`\0virtual:${id}`).slice("export const battleData = ".length, -1));
  },
}));
vi.mock("virtual:battle-data", async () => ({ battleData: await catalog("battle-data") }));
vi.mock("virtual:quest-battle-data", async () => ({
  battleData: await catalog("quest-battle-data"),
}));
vi.mock("virtual:quest-battle-data-v1", async () => ({
  battleData: await catalog("quest-battle-data-v1"),
}));
vi.mock("virtual:quest-battle-data-v2", async () => ({
  battleData: await catalog("quest-battle-data-v2"),
}));

import {
  applyCommand,
  createCampaignQuest,
  createCompactQuestSave,
  createQuestSave,
  drawInitialQuestOffers,
  loadQuestSave,
  type Command,
  type GameState,
} from "@ddbg/engine";
import type { BasicQuestId } from "../../../../packages/data/src/shared/quests/basic-quests";
import type { QuestStart } from "../../../../packages/data/src/shared/quest-save";
import {
  naturalParty,
  naturalQuest,
} from "../../../../packages/engine/tests/helpers/natural-quest";
import {
  normalizeSkillSlots,
  prepareHamlet,
  prepareHamletDay,
  useCombatProvisions,
} from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-prefix";
import { WEALD_NATURAL_ACT_TWO_CAMPAIGN_DRIVE } from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-seed-scan";
import { resolveBattleRoomTileId } from "../battle/resolve-battle-room-tile-id";
import { taskSources } from "./task-sources";

const packs = ["core", "cove"] as const;
const drawMode = "hamlet-quest-draw:cove-two";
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

it("Web 正式 taskSources 跑通 Cove Act I→II（击败 Drowned Crew I、部署 Siren II 与严格读档）", () => {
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
    taskSources,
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
    const save = createQuestSave(start, log, state, taskSources);
    const restored = loadQuestSave(JSON.parse(JSON.stringify(save)), taskSources);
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
      const run = naturalQuest(seed, quest, true, taskSources, 4, {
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
        expect(deployment, run.stopReason ?? undefined).toBeDefined();
        const log = [...commands, ...run.commands.slice(0, deployment!.commands)];
        const restored = reload(deployment!.state, log);
        const compact = createCompactQuestSave(start, log, deployment!.state, taskSources);
        const resumed = loadQuestSave(JSON.parse(JSON.stringify(compact)), taskSources);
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
        expect(resolveBattleRoomTileId(restored, restored.battle?.roomName)).toBe(
          "room_tile:cove:10",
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
