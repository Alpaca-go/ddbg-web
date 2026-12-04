import { expect } from "vitest";
import { savedCommandSchema } from "../../../data/src/shared/quest-save";
import { requireFaceTheThreatEmbarkPlanForSandbox } from "../../src/core/bosses/face-the-threat-embark-runtime";
import { ensureCampaignBossScriptsRegistered } from "../../src/shared/core/registry";
import { applyCommand, type Command, type GameState } from "../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../src/shared/dungeon/dungeon-quest-entry";
import { nextExpeditionLocationDecks } from "../../src/shared/hamlet/hamlet-location-embark";
import { coreParty, coreQuestSources } from "./core-quest";

export function applyCoveBossCommand(state: GameState, command: Command): GameState {
  const result = applyCommand(state, savedCommandSchema.parse(command) as Command);
  expect(result.events.filter((event) => event.type === "commandRefused")).toEqual([]);
  return result.state;
}

export function createCoveBossObjective(
  family: "siren" | "shambler" | "drowned-crew",
  level: 1 | 2 | 3,
  description: string,
) {
  const state = createCoreDungeonQuest(17, "quest:p019", "standard", coreParty, coreQuestSources);
  const d = state.dungeon!;
  const expedition = {
    ...d,
    campaignLevel: level,
    contentPacks: ["core", "cove"] as const,
    locationBossThreats: true as const,
    bossLocationSources: true as const,
    activeBossThreatScriptId: `boss:cove:${family}:${level}` as const,
    imminentThreatDescriptionCardId: description,
  };
  ensureCampaignBossScriptsRegistered(expedition.contentPacks);
  return {
    ...state,
    dungeon: {
      ...expedition,
      ...nextExpeditionLocationDecks(expedition, "quest:p019"),
      bossExpeditionRegion: "cove",
      explorationSetup: { ...d.explorationSetup!, dungeonLevel: level },
      phase: "awaitingRoom",
      position: d.rooms.find((room) => room.kind === "objective")!.id,
      rooms: d.rooms.map((room) =>
        room.kind === "objective" ? { ...room, revealed: true } : room,
      ),
      faceTheThreatEmbarkPlan: {
        ...requireFaceTheThreatEmbarkPlanForSandbox(expedition),
        roomPlacement: "edgeRoomsR30",
      },
    },
  } satisfies GameState;
}
