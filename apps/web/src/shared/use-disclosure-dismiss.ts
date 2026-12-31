import { useEffect, useRef } from "react";

/** 顶栏浮层优先处理退出。对话框打开时保留浏览器本身的焦点与取消行为。 */
export function useDisclosureDismiss(dismiss?: () => void) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (el: HTMLDetailsElement) => {
      if (dismiss) dismiss();
      else el.open = false;
    };
    const outside = (event: Event) => {
      const el = ref.current;
      if (!el?.open || el.contains(event.target as Node)) return;
      // 只把从菜单内移出的焦点当作退出。读档时版图首次获得焦点不代表玩家取消了菜单。
      if (
        event instanceof FocusEvent &&
        (!(event.relatedTarget instanceof Node) || !el.contains(event.relatedTarget))
      )
        return;
      close(el);
    };
    const escape = (event: KeyboardEvent) => {
      const el = ref.current;
      if (
        !el?.open ||
        event.key !== "Escape" ||
        event.isComposing ||
        event.defaultPrevented ||
        document.querySelector("dialog:modal")
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      close(el);
      el.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    window.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("keydown", escape, true);
    };
  }, [dismiss]);
  return ref;
}
