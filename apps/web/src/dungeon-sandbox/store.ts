import type { SavedRecord } from "./save/automatic-storage";
import { create } from "zustand";
import { applyCommand, readRevealedInitiative, QUEST_EVENT_LOG_LIMIT } from "@ddbg/engine";
import type { QuestStart, Command, GameEvent, GameState, DungeonState } from "@ddbg/engine";
import type { DungeonLayout } from "../../../../packages/data/src/shared/quests/dungeon-layout";
import type { loadQuestSave } from "@ddbg/engine";
import type { SaveMark, SaveTarget } from "./save/save-mark";
import { setup } from "./fixture-setup";
import type { Fixture } from "./fixture-types";

import { campaignCommand } from "./campaign-command";

export const useDungeonStore = create<{
  session: number;
  saveMark: SaveMark | null;
  backupStep: number | null;
  draftStep: number | null;
  backupWarning: string;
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
  restoreTask: (
    loaded: ReturnType<typeof loadQuestSave>,
    source: SaveTarget,
    origin?: SavedRecord,
  ) => void;
  reset: (mode: DungeonState["mode"]) => void;
  select: (page: number, fixture: Fixture) => void;
}>((set) => ({
  // 当前房间为导航就绪的测试注入点；没有通过走廊，也没有获得奖励。
  ...setup("standard"),
  session: 0,
  backupStep: null,
  draftStep: null,
  backupWarning: "",
  saveMark: null,
  eventLog: [],
  questStart: null,
  revealedInitiative: [],
  dispatch: (command) =>
    set((s) => {
      const recorded = campaignCommand(s.game, command);
      try {
        const result = applyCommand(s.game, recorded);
        return {
          game: result.state,
          events: result.events,
          eventLog: [...s.eventLog, ...result.events].slice(-QUEST_EVENT_LOG_LIMIT),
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
          eventLog: [...s.eventLog, refused].slice(-QUEST_EVENT_LOG_LIMIT),
          revealedInitiative: s.revealedInitiative,
          commands: s.commands,
        };
      }
    }),
  beginTask: (game, questStart) =>
    set((s) => ({
      session: s.session + 1,
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      saveMark: null,
      game,
      questStart,
      page: 1,
      fixture: "neutral",
      preview: null,
      events: [],
      eventLog: [],
      revealedInitiative: [],
      commands: [],
    })),
  restoreTask: (loaded, source, origin) =>
    set((s) => ({
      session: s.session + 1,
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      saveMark: { origin, target: source, action: "load", step: loaded.commands.length },
      game: loaded.game,
      questStart: loaded.start,
      commands: loaded.commands,
      events: loaded.events,
      eventLog: loaded.eventLog,
      revealedInitiative: loaded.revealedInitiative,
      page: 1,
      fixture: "neutral",
      preview: null,
    })),
  reset: (mode) =>
    set((s) => ({
      ...setup(mode, s.page, s.fixture),
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      saveMark: null,
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
  select: (page, fixture) =>
    set((s) => ({
      ...setup(s.game.dungeon!.mode, page, fixture),
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      saveMark: null,
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
}));
