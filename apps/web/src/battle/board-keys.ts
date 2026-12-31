import { useState, type KeyboardEvent, type FocusEvent } from "react";

/** 棋盘与站位表各留一个 Tab 入口。方向键可读不可选原因，也能抵达每个详情按钮。 */
export function useBoardKeys(ids: string[], first: string | undefined) {
  const [last, setLast] = useState("");
  const entry = ids.includes(last) ? last : (first ?? ids[0]);
  function onFocusCapture(event: FocusEvent<HTMLDivElement>) {
    const id = event.target.dataset.battleKey;
    if (id) setLast(id);
  }
  function onBlurCapture(event: FocusEvent<HTMLDivElement>) {
    // 站位表重新进入时从可选目标开始，避免缩小窗口后只剩折叠行可聚焦。
    if (!event.currentTarget.contains(event.relatedTarget)) setLast("");
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const button = event.target;
    if (
      !(button instanceof HTMLButtonElement) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.defaultPrevented
    )
      return;
    if (
      event.key === "Tab" &&
      button.getAttribute("aria-pressed") === "true" &&
      !button.closest("dialog")
    ) {
      const confirm = button
        .closest(".tt-root")
        ?.querySelector<HTMLButtonElement>("[data-confirm-skill]:enabled");
      if (confirm) {
        event.preventDefault();
        confirm.focus();
      }
      return;
    }
    const step =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? 1
          : 0;
    if (!step && event.key !== "Home" && event.key !== "End") return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-battle-key]"),
    ).filter((b) => b.getClientRects().length);
    const index = buttons.indexOf(button);
    if (index < 0) return;
    event.preventDefault();
    const next = step
      ? (index + step + buttons.length) % buttons.length
      : event.key === "Home"
        ? 0
        : buttons.length - 1;
    buttons[next]?.focus();
  }
  return {
    onBlurCapture,
    group: {
      onKeyDown,
      onFocusCapture,
      "aria-description": "方向键切换，回车选择，选定目标后按 Tab 前往确认",
    },
    item: (id: string) => ({ "data-battle-key": id, tabIndex: entry === id ? 0 : -1 }),
  };
}
