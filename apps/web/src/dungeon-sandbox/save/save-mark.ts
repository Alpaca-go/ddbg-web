export type SaveTarget = "quick" | "file" | "auto" | "draft" | number;
export type SaveMark = { target: SaveTarget; action: "load" | "save"; step: number };

export function saveStatus(mark: SaveMark | null, step: number) {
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
            : "存档位 " + mark.target;
  if (step !== mark.step) return `${name} · 第 ${mark.step} 步后有未保存操作`;
  if (mark.action === "load") return `已读取${name} · 第 ${step} 步`;
  if (mark.target === "file") return `已发起存档文件下载 · 第 ${step} 步`;
  return `已保存到${name} · 第 ${step} 步`;
}
