import { captureQuestRecoveryDraft } from "@ddbg/engine";
import { checkpoint } from "./checkpoint";
import { useDungeonStore } from "../store";
import { draftKey, rotateAutomatic, writeDraft } from "./automatic-storage";
import { saveQuest } from "./quest-save-runtime";
import { slotInfo } from "./save-summary";

type Progress = ReturnType<typeof useDungeonStore.getState>;

/** 仅观察引擎已接受的命令。节点可早于当前步，但不得跨战役、倒序完成或改写手动档。 */
export function watchAutosaves() {
  const initial = useDungeonStore.getState();
  const start = initial.questStart;
  if (!start) return;
  let stopped = false;
  let working = false;
  let verified = initial.saveMark ? initial.commands.length : -1;
  let drafted = -1;
  let ownDraft: string | undefined;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const pending: { state: Progress; label: string }[] = [];
  const current = () =>
    !stopped &&
    useDungeonStore.getState().session === initial.session &&
    useDungeonStore.getState().questStart === start;
  const warn = (kind: string) => {
    if (current()) useDungeonStore.setState({ backupWarning: kind + "失败，请导出存档文件。" });
  };

  async function flush() {
    if (working) return;
    working = true;
    try {
      while (current() && pending.length) {
        const {
          state: { game, commands },
          label,
        } = pending.shift()!;
        try {
          const info = slotInfo(game, start!, commands.length, label);
          const save = await saveQuest(start!, commands, game);
          if (!current()) return;
          await rotateAutomatic(localStorage, JSON.stringify({ ...info, save }), () => {
            if (!current()) throw new Error("战役已切换");
          });
          verified = commands.length;
          useDungeonStore.setState({ backupStep: verified, backupWarning: "" });
          // 只收起本页同一局已被节点覆盖的草稿，其他标签页和更晚一步均保留。
          if (ownDraft && drafted <= verified && localStorage.getItem(draftKey) === ownDraft) {
            localStorage.removeItem(draftKey);
            ownDraft = undefined;
          }
        } catch {
          warn("自动备份");
        }
      }
    } finally {
      working = false;
    }
  }
  function enqueue(state: Progress, label: string) {
    pending.push({ state, label });
    if (pending.length > 3) pending.shift();
    void flush();
  }

  function clearTimers() {
    clearTimeout(quiet);
    clearTimeout(deadline);
    deadline = undefined;
  }
  function draft() {
    clearTimers();
    if (!current()) return;
    const { game, commands } = useDungeonStore.getState();
    const step = commands.length;
    if (
      step <= Math.max(verified, drafted) ||
      game.dungeon?.campaignVictory ||
      game.dungeon?.campaignFailure
    )
      return;
    try {
      const save = captureQuestRecoveryDraft(start!, commands, game);
      const json = JSON.stringify({ ...slotInfo(game, start!, step), save });
      const now = Date.now();
      writeDraft(localStorage, json, now);
      ownDraft = now + "|" + json;
      drafted = step;
    } catch {
      warn("恢复草稿写入");
    }
  }
  const hide = () => {
    if (document.visibilityState === "hidden") draft();
  };
  const watch = useDungeonStore.subscribe((state, prev) => {
    if (!current() || state.commands === prev.commands || !state.commands.length) return;
    const label = checkpoint(prev.game, state.game, state.commands.at(-1)!);
    if (label) enqueue(state, label);
    clearTimeout(quiet);
    quiet = setTimeout(draft, 1800);
    deadline ??= setTimeout(draft, 15000);
  });
  if (!initial.saveMark && !initial.commands.length) enqueue(initial, "进入地牢");
  window.addEventListener("pagehide", draft);
  document.addEventListener("visibilitychange", hide);
  return () => {
    stopped = true;
    pending.length = 0;
    watch();
    clearTimers();
    window.removeEventListener("pagehide", draft);
    document.removeEventListener("visibilitychange", hide);
  };
}
