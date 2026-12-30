import { captureQuestRecoveryDraft } from "@ddbg/engine";
import { checkpoint } from "./checkpoint";
import { useDungeonStore } from "../store";
import { draftKey, rotateAutomatic, writeDraft, type SavedRecord } from "./automatic-storage";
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
  let checkpointRecord: SavedRecord | undefined;
  const localKey =
    draftKey + "." + Array.from(crypto.getRandomValues(new Uint32Array(4))).join(".");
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

  // 节点与草稿写入完全相同的压缩文本。即使页面被冻结，别页轮换也不会删掉本局。
  function retain(record: SavedRecord, step: number) {
    checkpointRecord = record;
    verified = step;
    if (drafted > step) return;
    localStorage.setItem(localKey, record.raw);
    drafted = step;
  }

  function checkShared() {
    if (!current() || !checkpointRecord) return;
    const { key, raw } = checkpointRecord;
    try {
      if (localStorage.getItem(key) === raw) return;
      if (drafted <= verified && localStorage.getItem(localKey) !== raw) {
        localStorage.setItem(localKey, raw);
        drafted = verified;
      }
      checkpointRecord = undefined;
      useDungeonStore.setState({ backupStep: null, draftStep: drafted });
    } catch {
      useDungeonStore.setState({ backupStep: null, draftStep: null });
      warn("轮换后保留草稿");
    }
  }
  function onStorage(event: StorageEvent) {
    if (event.key === checkpointRecord?.key || event.key === null) checkShared();
  }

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
          await rotateAutomatic(
            localStorage,
            JSON.stringify({ ...info, save }),
            () => {
              if (!current()) throw new Error("战役已切换");
            },
            Date.now(),
            (record) => retain(record, commands.length),
          );
          if (!current()) return;
          useDungeonStore.setState({
            backupStep: verified,
            draftStep: drafted > verified ? drafted : null,
            backupWarning: "",
          });
          checkShared();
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
    checkShared();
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
      writeDraft(localStorage, json, Date.now(), localKey);
      drafted = step;
      useDungeonStore.setState({ draftStep: step });
    } catch {
      warn("恢复草稿写入");
    }
  }
  const hide = () => {
    if (document.visibilityState === "hidden") draft();
    else checkShared();
  };
  // 只有本页退出且备份仍在时，才回收完全重复的副本。更新的草稿仍保留。
  function release() {
    const record = checkpointRecord;
    if (!record) return;
    try {
      if (
        localStorage.getItem(record.key) === record.raw &&
        localStorage.getItem(localKey) === record.raw
      )
        localStorage.removeItem(localKey);
    } catch {
      // 保留重复条目也安全，恢复列表按内容折叠。
    }
  }
  const leave = (event: PageTransitionEvent) => {
    draft();
    if (!event.persisted) release();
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
  if (initial.saveMark?.target === "auto" && initial.saveMark.origin) {
    try {
      retain(initial.saveMark.origin, verified);
      checkShared();
    } catch {
      warn("保留自动备份副本");
    }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", checkShared);
  document.addEventListener("visibilitychange", hide);
  return () => {
    stopped = true;
    pending.length = 0;
    watch();
    clearTimers();
    release();
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pagehide", leave);
    window.removeEventListener("pageshow", checkShared);
    document.removeEventListener("visibilitychange", hide);
  };
}
