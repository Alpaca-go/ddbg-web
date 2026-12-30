import { create } from "zustand";

const key = "ddbg.battle.shortcut-keys";
function read() {
  try {
    return localStorage.getItem(key) === "on";
  } catch {
    return false;
  }
}

// 只影响界面，命令仍由每一次按键单独发出。浏览器禁用存储时，本页仍可切换。
export const useBattleShortcuts = create<{ enabled: boolean; change: (enabled: boolean) => void }>(
  (set) => ({
    enabled: read(),
    change(enabled) {
      set({ enabled });
      try {
        localStorage.setItem(key, enabled ? "on" : "off");
      } catch {
        /* 保留本页选择 */
      }
    },
  }),
);
