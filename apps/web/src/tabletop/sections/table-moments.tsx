import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { GameState } from "@ddbg/engine";
import { useDungeonDisplay } from "../../dungeon-sandbox/store";
import { TokenFace } from "../../battle/battle-insight";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { useTabletopFormalUi } from "../tabletop-formal-ui-context";
import { tableMoment } from "./table-moment";
import { useTableSound, cueForAction } from "./table-sound";
import "./table-moments.css";

export function TableMoments({ game }: { game: GameState }) {
  const action = useDungeonDisplay((s) => s.tableAction);
  const speed = useDungeonDisplay((s) => s.diceSpeed);
  const fast = useDungeonDisplay((s) => s.quickBattle || s.diceSpeed === "fast");
  const feedback = useTabletopFormalUi()?.feedback;
  const moment = useMemo(() => tableMoment(game, action), [game, action]);
  const [closed, close] = useState<typeof action>();
  const banner = useRef<HTMLElement>(null);
  // 普通提示沿对应英雄或村庄操作区定位，不占用桌面网格。
  useLayoutEffect(() => {
    const el = banner.current;
    const root = el?.offsetParent;
    if (!el || !root || !moment || moment.major) return;
    const town = root.querySelector(".town-operation");
    const hero =
      !town && moment.hero
        ? root.querySelector('[data-party-id="' + CSS.escape(moment.hero) + '"]')
        : null;
    const anchor = hero ?? town;
    if (!anchor) return;
    const place = () => {
      const box = anchor.getBoundingClientRect(),
        base = root.getBoundingClientRect();
      if (!box.width) return;
      const x = hero ? box.right + 10 : box.left + (box.width - el.offsetWidth) / 2;
      const y = hero
        ? box.bottom - el.offsetHeight
        : box.bottom - el.offsetHeight - (anchor.querySelector(".town-start") ? 14 : 66);
      el.style.left = Math.max(6, Math.min(x - base.left, base.width - el.offsetWidth - 6)) + "px";
      el.style.top =
        Math.max(base.height * 0.18, Math.min(y - base.top, base.height - el.offsetHeight - 8)) +
        "px";
      el.style.bottom = "auto";
      el.style.translate = "none";
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(anchor);
    resize.observe(root);
    return () => resize.disconnect();
  }, [action, moment, closed]);
  const home =
    game.dungeon?.hamlet ||
    game.dungeon?.hamletReturn ||
    game.dungeon?.pending?.id.startsWith("dungeon-rest:");
  useTableSound(
    action,
    home ? "embers" : "cellar",
    cueForAction(action, feedback?.impacts ?? [], moment?.sound),
  );
  useEffect(() => {
    if (!action || !moment) return;
    const dismiss = () => close(action);
    const timer = setTimeout(
      dismiss,
      (moment.major ? 3500 : 2200) * (fast ? 0.55 : speed === "slow" ? 1.4 : 1),
    );
    const skip = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !e.defaultPrevented &&
        !(
          e.target instanceof Element &&
          e.target.closest("input,select,button,textarea,[contenteditable]")
        )
      )
        dismiss();
    };
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [action, moment, fast, speed]);
  if (!moment || !action || closed === action) return null;
  const local = !moment.major && (moment.item || moment.sound === "coin" || moment.hero);
  const unit = game.battle?.entities.find((u) => u.id === (moment.hero ?? moment.boss));
  return (
    <aside
      ref={banner}
      aria-live="polite"
      aria-atomic="true"
      className="table-moment"
      data-kind={action.kind}
      data-size={moment.major ? "major" : local ? "local" : "panel"}
      data-tone={moment.tone}
      data-major={moment.major}
      data-still={speed === "off"}
      data-testid="table-moment"
      key={moment.title + moment.detail}
    >
      {unit && <TokenFace e={unit} fallback={moment.title[0]!} />}
      {moment.item && (
        <div className="moment-item">
          <CoreboxPrintCardFace deck="trinket" cardId={moment.item} testId="moment-trinket" />
        </div>
      )}
      <div>
        <b>
          {action.kind === "preview" ? "预演 · " : ""}
          {moment.title}
        </b>
        <p>{moment.detail}</p>
      </div>
    </aside>
  );
}
