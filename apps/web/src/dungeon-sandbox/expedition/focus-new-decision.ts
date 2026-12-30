/** 上一步按钮被移除后把键盘焦点交给新决定。不抢走输入、弹窗或仍有效的操作。 */
export function focusNewDecision(node: HTMLElement | null) {
  if (!node || document.querySelector("dialog[open]")) return;
  const active = document.activeElement;
  if (active && active !== document.body && !active.matches(":disabled")) return;
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: "nearest", inline: "nearest" });
}
