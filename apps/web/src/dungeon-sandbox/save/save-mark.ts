import type { SavedRecord } from "./automatic-storage";

export type SaveTarget = "quick" | "file" | "auto" | "draft" | "battle" | number;
export type SaveMark = {
  target: SaveTarget;
  action: "load" | "save";
  step: number;
  origin?: SavedRecord | undefined;
  change?: string | undefined;
};
export type LoadOptions = {
  origin?: SavedRecord | undefined;
  progress?: (value: import("./quest-replay").ReplayProgress) => void;
};
export type Restore = (json: string, source: SaveTarget, options: LoadOptions) => Promise<boolean>;

/** 节点轮换由独立保护副本接管。草稿补压缩不改变时间与会话。 */
export function localSaveChange(mark: SaveMark, storage: Pick<Storage, "getItem">) {
  const { origin, target } = mark;
  if (!origin || target === "auto") return;
  const current = storage.getItem(origin.key);
  if (current === origin.raw) return;
  if (target === "draft") {
    if (!current) return "读取的草稿已移除。";
    const separator = origin.raw.indexOf("|");
    if (separator > 0 && current.startsWith(origin.raw.slice(0, separator + 1))) return;
    return "读取的草稿已有新进度。";
  }
  const name = target === "quick" ? "快捷档" : "存档位 " + target + " ";
  return name + (current === null ? "已由其他页面移除。" : "已由其他页面更新。");
}

export function saveStatus(
  saved: SaveMark | null,
  step: number,
  backup: number | null = null,
  draft: number | null = null,
) {
  const mark = saved?.change ? null : saved;
  // 同一局的草稿与节点相同时只保留节点。旧读档来源不能盖住更新的恢复点。
  const latest = Math.max(draft ?? -1, backup ?? -1);
  const isDraft = draft === latest && backup !== latest;
  const source = isDraft ? "draft" : "auto";
  const fromRecovery = mark?.target === "auto" || mark?.target === "draft";
  const refreshed =
    fromRecovery && mark.step === latest && (mark.target !== source || step > latest);
  if (latest >= 0 && (!mark || latest > mark.step || refreshed)) {
    const label = isDraft ? "恢复草稿" : "自动备份";
    return label + " · 第 " + latest + " 步" + (step > latest ? " · 当前 " + step + " 步" : "");
  }
  if (!mark) return step ? "尚未保存 · 第 " + step + " 步" : "";
  const name =
    mark.target === "quick"
      ? "本机快捷档"
      : mark.target === "file"
        ? "存档文件"
        : mark.target === "auto"
          ? "自动备份"
          : mark.target === "draft"
            ? "恢复草稿"
            : mark.target === "battle"
              ? "本战开局"
              : "存档位 " + mark.target;
  if (step !== mark.step) return `${name} · 第 ${mark.step} 步后有未保存操作`;
  if (mark.action === "load") return `已读取${name} · 第 ${step} 步`;
  if (mark.target === "file") return `已发起存档文件下载 · 第 ${step} 步`;
  return `已保存到${name} · 第 ${step} 步`;
}
