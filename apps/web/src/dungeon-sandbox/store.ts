import { create } from "zustand";
import { applyCommand, readRevealedInitiative } from "@ddbg/engine";
import type { QuestStart, Command, GameEvent, GameState, DungeonState } from "@ddbg/engine";
import type { DungeonLayout } from "../../../../packages/data/src/shared/quests/dungeon-layout";
import { loadQuestSave } from "@ddbg/engine";
import { setup } from "./fixture-setup";
import type { Fixture } from "./fixture-types";

const MAX_DUNGEON_EVENT_LOG = 200;

export const useDungeonStore = create<{
  game: GameState;
  page: number;
  fixture: Fixture;
  preview: DungeonLayout | null;
  events: readonly GameEvent[];
  eventLog: readonly GameEvent[];
  revealedInitiative: ReturnType<typeof readRevealedInitiative>;
  commands: readonly Command[];
  questStart: QuestStart | null;
  dispatch: (command: Command) => void;
  beginTask: (game: GameState, start: QuestStart) => void;
  restoreTask: (loaded: ReturnType<typeof loadQuestSave>) => void;
  reset: (mode: DungeonState["mode"]) => void;
  select: (page: number, fixture: Fixture) => void;
}>((set) => ({
  // 当前房间为导航就绪的测试注入点；没有通过走廊，也没有获得奖励。
  ...setup("standard"),
  eventLog: [],
  questStart: null,
  revealedInitiative: [],
  dispatch: (command) =>
    set((s) => {
      const recorded: Command = {
        ...command,
        allTrinkets: true,
        inventoryOverflow: true,
        ...(command.type === "startBattle" && s.game.dungeon?.contentPacks?.includes("cove")
          ? { coveShanties: "stance-tie" as const }
          : {}),
        ...(!s.game.battle?.pending &&
        !s.game.dungeon?.pending &&
        !s.game.trinketChoice &&
        !s.game.inventoryOverflowHold
          ? { chainCrowding: true as const }
          : {}),
        ...(s.game.dungeon?.shriekerProvisionSkipRolls ||
        ((s.game.dungeon?.wealdHigherBosses ||
          (command.type === "establishImminentThreat" && command.wealdHigherBosses)) &&
          !s.game.dungeon?.pending &&
          !s.game.battle?.pending &&
          !s.game.trinketChoice &&
          !s.game.inventoryOverflowHold)
          ? { shriekerProvisionSkipRolls: true as const }
          : {}),
        ...(command.type === "restDungeon" && s.game.dungeon?.rest?.questId === "quest:weald:p008"
          ? { printedRestBudget: true as const }
          : {}),
        ...(command.type === "prepareDungeonBattle" &&
        s.game.dungeon?.bossExpeditionRegion === "warrens" &&
        s.game.dungeon?.questDistribution?.questId === "quest:p019"
          ? { warrensBossTwoStep: true as const }
          : {}),
        ...(command.type === "resolveChoice" ? { bossEdgeRooms: true } : {}),
      };
      try {
        const result = applyCommand(s.game, recorded);
        return {
          game: result.state,
          events: result.events,
          eventLog: [...s.eventLog, ...result.events].slice(-MAX_DUNGEON_EVENT_LOG),
          revealedInitiative: result.state.battle?.encounter
            ? readRevealedInitiative(s.revealedInitiative, result.events)
            : [],
          commands: result.events.some((e) => e.type === "commandRefused")
            ? s.commands
            : [...s.commands, recorded],
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "命令执行发生未预期错误";
        const refused: GameEvent = { type: "commandRefused", message };
        return {
          game: s.game,
          events: [refused],
          eventLog: [...s.eventLog, refused].slice(-MAX_DUNGEON_EVENT_LOG),
          revealedInitiative: s.revealedInitiative,
          commands: s.commands,
        };
      }
    }),
  beginTask: (game, questStart) =>
    set({
      game,
      questStart,
      page: 1,
      fixture: "neutral",
      preview: null,
      events: [],
      eventLog: [],
      revealedInitiative: [],
      commands: [],
    }),
  restoreTask: (loaded) =>
    set({
      game: loaded.game,
      questStart: loaded.start,
      commands: loaded.commands,
      events: loaded.events,
      eventLog: loaded.events.slice(-MAX_DUNGEON_EVENT_LOG),
      revealedInitiative: loaded.revealedInitiative,
      page: 1,
      fixture: "neutral",
      preview: null,
    }),
  reset: (mode) =>
    set((s) => ({
      ...setup(mode, s.page, s.fixture),
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
  select: (page, fixture) =>
    set((s) => ({
      ...setup(s.game.dungeon!.mode, page, fixture),
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
}));
