import type { SavedRecord } from "./save/automatic-storage";
import { create } from "zustand";
import type { CampaignJournal, readRevealedInitiative } from "@ddbg/engine";
import type { QuestStart, Command, GameEvent, GameState, DungeonState } from "@ddbg/engine";
import type { DungeonLayout } from "../../../../packages/data/src/shared/quests/dungeon-layout";
import type { loadQuestSave } from "@ddbg/engine";
import type { SaveMark, SaveTarget } from "./save/save-mark";
import { setup } from "./fixture-setup";
import type { Fixture } from "./fixture-types";

import { campaignAction } from "./campaign-action";

export const useDungeonStore = create<{
  session: number;
  fileMenuOpen: boolean;
  journal: CampaignJournal;
  quickBattle: boolean;
  quickSummary: string;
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
  fileMenuOpen: false,
  journal: {},
  quickBattle: false,
  quickSummary: "",
  backupStep: null,
  draftStep: null,
  backupWarning: "",
  saveMark: null,
  eventLog: [],
  questStart: null,
  revealedInitiative: [],
  dispatch: (command) => set((s) => campaignAction(s, command, !!s.questStart && s.quickBattle)),
  beginTask: (game, questStart) =>
    set((s) => ({
      session: s.session + 1,
      fileMenuOpen: false,
      quickSummary: "",
      journal: {},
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
      fileMenuOpen: false,
      quickSummary: "",
      journal: loaded.journal,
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
      fileMenuOpen: false,
      quickSummary: "",
      journal: {},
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
      fileMenuOpen: false,
      quickSummary: "",
      journal: {},
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      saveMark: null,
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
}));
