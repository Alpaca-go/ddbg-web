import { create } from "zustand";
import type { CampaignJournal, readRevealedInitiative } from "@ddbg/engine";
import type { QuestStart, Command, GameEvent, GameState, DungeonState } from "@ddbg/engine";
import type { DungeonLayout } from "../../../../packages/data/src/shared/quests/dungeon-layout";
import type { loadQuestSave } from "@ddbg/engine";
import type { SaveMark, SaveTarget } from "./save/save-mark";
import { setup } from "./fixture-setup";
import type { Fixture } from "./fixture-types";

import { campaignAction } from "./campaign-action";
import {
  canAdvanceOrder,
  commitPlannedTurn,
  planAction,
  readRoundOrder,
  rememberRoundOrder,
  undoPlannedAction,
  type TurnPlan,
} from "./round-plan";
import type { DungeonDispatch } from "./view-props";

type DungeonStore = {
  // 仅供界面展示。命令日志与存档始终读取已结算的真实状态。
  beforeRoll?: DungeonStore | undefined;
  diceSpeed?: "slow" | "normal" | "fast" | "off";
  dice?: import("../dice/throws").Throw[];
  session: number;
  fileMenuOpen: boolean;
  quickBattle: boolean;
  roundOrder: boolean;
  setRoundOrder: (enabled: boolean) => void;
  plan: TurnPlan | null;
  planError: string;
  undoAction: () => void;
  commitTurn: () => void;
  autoDraw: boolean;
  safeStart: boolean;
  quickSummary: string;
  journal: CampaignJournal;
  saveMark: SaveMark | null;
  backupStep: number | null;
  draftStep: number | null;
  backupWarning: string;
  endingNotice: string;
  game: GameState;
  page: number;
  fixture: Fixture;
  preview: DungeonLayout | null;
  events: readonly GameEvent[];
  eventLog: readonly GameEvent[];
  revealedInitiative: ReturnType<typeof readRevealedInitiative>;
  commands: readonly Command[];
  questStart: QuestStart | null;
  dispatch: DungeonDispatch;
  beginTask: (game: GameState, start: QuestStart) => void;
  restoreTask: (
    loaded: ReturnType<typeof loadQuestSave>,
    source: SaveTarget,
    origin?: SaveMark["origin"],
  ) => void;
  reset: (mode: DungeonState["mode"]) => void;
  select: (page: number, fixture: Fixture) => void;
};
export const useDungeonStore = create<DungeonStore>((set) => ({
  // 当前房间为导航就绪的测试注入点；没有通过走廊，也没有获得奖励。
  ...setup("standard"),
  session: 0,
  fileMenuOpen: false,
  quickBattle: false,
  roundOrder: readRoundOrder(),
  plan: null,
  planError: "",
  setRoundOrder: (enabled) =>
    set((s) => {
      if (s.beforeRoll || s.plan || s.roundOrder === enabled) return s;
      rememberRoundOrder(enabled);
      const first =
        enabled && s.questStart && canAdvanceOrder(s.game)
          ? campaignAction(s, { type: "drawInitiative" }, false)
          : {};
      return { ...first, roundOrder: enabled, planError: "" };
    }),
  undoAction: () => set(undoPlannedAction),
  commitTurn: () => set((s) => (s.beforeRoll ? s : commitPlannedTurn(s))),
  autoDraw: false,
  safeStart: false,
  quickSummary: "",
  journal: { quests: [] },
  backupStep: null,
  draftStep: null,
  backupWarning: "",
  endingNotice: "",
  saveMark: null,
  eventLog: [],
  questStart: null,
  revealedInitiative: [],
  dispatch: (command, follow) =>
    set((s) =>
      s.beforeRoll
        ? s
        : s.questStart && s.roundOrder
          ? planAction(s, command, s.quickBattle, follow)
          : campaignAction(s, command, !!s.questStart && s.quickBattle, follow),
    ),
  beginTask: (game, questStart) =>
    set((s) => ({
      plan: null,
      planError: "",
      journal: { quests: [] },
      session: s.session + 1,
      autoDraw: false,
      safeStart: false,
      fileMenuOpen: false,
      quickSummary: "",
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      endingNotice: "",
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
      plan: null,
      planError: "",
      session: s.session + 1,
      autoDraw: false,
      safeStart: false,
      fileMenuOpen: false,
      quickSummary: "",
      backupStep: source === "auto" && origin ? loaded.commands.length : null,
      draftStep: null,
      backupWarning: "",
      endingNotice: "",
      saveMark: { target: source, action: "load", step: loaded.commands.length, origin },
      game: loaded.game,
      journal: loaded.journal,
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
      plan: null,
      planError: "",
      ...setup(mode, s.page, s.fixture),
      journal: { quests: [] },
      fileMenuOpen: false,
      quickSummary: "",
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      endingNotice: "",
      saveMark: null,
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
  select: (page, fixture) =>
    set((s) => ({
      plan: null,
      planError: "",
      ...setup(s.game.dungeon!.mode, page, fixture),
      journal: { quests: [] },
      fileMenuOpen: false,
      quickSummary: "",
      backupStep: null,
      draftStep: null,
      backupWarning: "",
      endingNotice: "",
      saveMark: null,
      eventLog: [],
      questStart: null,
      revealedInitiative: [],
    })),
}));

export function useDungeonDisplay<T>(select: (s: DungeonStore) => T) {
  return useDungeonStore((s) => select(s.beforeRoll ?? s));
}
