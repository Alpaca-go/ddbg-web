import type { SavedRecord } from "./automatic-storage";

export type SaveTarget = "quick" | "file" | "auto" | "draft" | "battle" | number;
export type SaveMark = {
  target: SaveTarget;
  action: "load" | "save";
  step: number;
  origin?: SavedRecord | undefined;
};
export type LoadOptions = {
  origin?: SavedRecord | undefined;
  progress?: (value: import("./quest-replay").ReplayProgress) => void;
};
export type Restore = (json: string, source: SaveTarget, options: LoadOptions) => Promise<boolean>;

export function saveStatus(
  mark: SaveMark | null,
  step: number,
  backup: number | null = null,
  draft: number | null = null,
) {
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
