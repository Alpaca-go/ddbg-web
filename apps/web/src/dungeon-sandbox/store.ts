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
  turnPreview,
  undoPlannedAction,
  type TurnPlan,
} from "./round-plan";
import type { DungeonDispatch } from "./view-props";

type DungeonStore = {
  tableAction?: TableAction | undefined;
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
export type TableAction =
  | { kind: "preview" | "live"; events: readonly GameEvent[]; command: Command; before: GameState }
  | { kind: "undo"; command: Command }
  | { kind: "commit"; actor: string };

// 快速回合和自动续抽可能跨过多条命令。按事件引用找到本次新增部分，兼容日志截尾。
function applyInput(s: DungeonStore, ...args: Parameters<DungeonDispatch>) {
  if (s.beforeRoll) return s;
  const [command, follow] = args;
  const result =
    s.questStart && s.roundOrder
      ? planAction(s, command, s.quickBattle, follow)
      : campaignAction(s, command, !!s.questStart && s.quickBattle, follow);
  const next = { ...s, ...result };
  const before = turnPreview(s);
  const after = turnPreview(next);
  if (after.commands === before.commands) return { ...result, tableAction: undefined };
  const last = before.eventLog.at(-1);
  const events = after.eventLog.slice(last ? after.eventLog.lastIndexOf(last) + 1 : 0);
  const tableAction: TableAction = {
    kind: next.plan ? "preview" : "live",
    events,
    command,
    before: before.game,
  };
  return { ...result, tableAction };
}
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
      return { ...first, roundOrder: enabled, planError: "", tableAction: undefined };
    }),
  undoAction: () =>
    set((s) => {
      const command = s.plan?.steps.at(-1)?.commands.at(-1);
      if (!command || s.beforeRoll) return s;
      return { ...undoPlannedAction(s), tableAction: { kind: "undo", command } };
    }),
  commitTurn: () =>
    set((s) =>
      s.beforeRoll || !s.plan?.ready
        ? s
        : { ...commitPlannedTurn(s), tableAction: { kind: "commit", actor: s.plan.actorId } },
    ),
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
  dispatch: (...args) => set((s) => applyInput(s, ...args)),
  beginTask: (game, questStart) =>
    set((s) => ({
      tableAction: undefined,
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
      tableAction: undefined,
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
      tableAction: undefined,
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
      tableAction: undefined,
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
