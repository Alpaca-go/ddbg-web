import { captureQuestRecoveryDraft } from "@ddbg/engine";
import { checkpoint } from "./checkpoint";
import { useDungeonStore } from "../store";
import {
  compactDraft,
  newDraftKey,
  rotateAutomatic,
  writeDraft,
  type SavedRecord,
} from "./automatic-storage";
import { saveQuest } from "./quest-save-runtime";
import { slotInfo } from "./save-summary";

type Progress = ReturnType<typeof useDungeonStore.getState>;
const draftKeys = new WeakMap<NonNullable<Progress["questStart"]>, string>();
function sessionKey(start: NonNullable<Progress["questStart"]>) {
  const key = draftKeys.get(start) ?? newDraftKey();
  draftKeys.set(start, key);
  return key;
}

/** 重试前同步保留此会话的原进度。写入失败必须停在原局。 */
export function preserveBeforeRetry() {
  const { game, commands, questStart } = useDungeonStore.getState();
  if (!questStart) throw new Error("无法保留当前战役");
  const save = captureQuestRecoveryDraft(questStart, commands, game);
  const json = JSON.stringify({ ...slotInfo(game, questStart, commands.length, "重试前"), save });
  try {
    writeDraft(localStorage, sessionKey(questStart), json);
  } catch {
    throw new Error("重试前草稿写入失败，保留当前进度。请先导出存档。");
  }
}

/** 仅观察引擎已接受的命令。节点可早于当前步，但不得跨战役、倒序完成或改写手动档。 */
export function watchAutosaves() {
  const initial = useDungeonStore.getState();
  const start = initial.questStart;
  if (!start) return;
  let stopped = false;
  let working = false;
  let verified = initial.saveMark ? initial.commands.length : -1;
  let checkpointRecord: SavedRecord | undefined;
  let drafted = -1;
  const draftKey = sessionKey(start);
  let lastTime = 0;
  const timestamp = () => (lastTime = Math.max(lastTime + 1, Date.now()));
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const pending: { state: Progress; label: string; time: number }[] = [];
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
    localStorage.setItem(draftKey, record.raw);
    drafted = step;
  }

  function checkShared() {
    if (!current() || !checkpointRecord) return;
    const { key, raw } = checkpointRecord;
    try {
      if (localStorage.getItem(key) === raw) return;
      if (drafted <= verified && localStorage.getItem(draftKey) !== raw) {
        localStorage.setItem(draftKey, raw);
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
          time,
        } = pending.shift()!;
        try {
          const info = slotInfo(game, start!, commands.length, label);
          const save = await saveQuest(start!, commands, game);
          if (!current()) return;
          const rotated = await rotateAutomatic(
            localStorage,
            JSON.stringify({ ...info, save }),
            () => {
              if (!current()) throw new Error("战役已切换");
            },
            time,
            (compressed) => {
              if (drafted >= commands.length) return;
              writeDraft(localStorage, draftKey, compressed, time);
              drafted = commands.length;
              useDungeonStore.setState({ draftStep: drafted });
            },
            (record) => retain(record, commands.length),
          );
          if (!current()) return;
          if (!rotated) continue;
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
    pending.push({ state, label, time: timestamp() });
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
    checkShared();
    const { game, commands } = useDungeonStore.getState();
    const step = commands.length;
    if (step <= verified || game.dungeon?.campaignVictory || game.dungeon?.campaignFailure) return;
    try {
      if (step === drafted && localStorage.getItem(draftKey) !== null) return;
      const save = captureQuestRecoveryDraft(start!, commands, game);
      const json = JSON.stringify({ ...slotInfo(game, start!, step), save });
      const raw = writeDraft(localStorage, draftKey, json, timestamp());
      if (raw.length > 64 * 1024 && document.visibilityState !== "hidden")
        void compactDraft(localStorage, draftKey, raw).catch(() => {
          // 已同步保留完整 JSON。压缩失败不影响读取。
        });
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
  // 只有本页退出且备份仍在时，才回收完全重复的副本。重试前、更新的草稿均保留。
  function release() {
    const record = checkpointRecord;
    if (!record) return;
    try {
      if (
        localStorage.getItem(record.key) === record.raw &&
        localStorage.getItem(draftKey) === record.raw
      )
        localStorage.removeItem(draftKey);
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
