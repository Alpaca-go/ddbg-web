import { useMemo, useRef, useState, useLayoutEffect } from "react";
import type { GameEvent, GameState } from "@ddbg/engine";
import { battleLines, type BattleLine } from "../../battle/battle-feedback";
import { useDungeonDisplay } from "../../dungeon-sandbox/store";
import { partyName } from "../../shared/hero-name";
import { stepName } from "./turn-review";
import "./battle-record.css";

export function useBattleFeedback(game: GameState | null) {
  const action = useDungeonDisplay((s) => s.tableAction);
  const history = useDungeonDisplay((s) => s.eventLog);
  const plan = useDungeonDisplay((s) => s.plan);
  const fast = useDungeonDisplay((s) => s.quickBattle || s.diceSpeed === "fast");
  const off = useDungeonDisplay((s) => s.diceSpeed === "off");
  const [selected, setSelected] = useState<GameEvent>();
  useLayoutEffect(() => setSelected(undefined), [action]);
  const [expired, expire] = useState(action);
  useLayoutEffect(() => {
    if (!action || !("events" in action)) return;
    const timer = setTimeout(() => expire(action), fast ? 850 : 1750);
    return () => clearTimeout(timer);
  }, [action, fast]);
  const lines = useMemo(() => {
    if (!game?.battle) return [];
    const saved = battleLines(game, history);
    const previews = plan?.steps.at(-1)?.eventLog;
    if (previews) {
      const prior = new Set(history);
      saved.push(
        ...battleLines(
          game,
          previews.filter((e) => !prior.has(e)),
          true,
        ),
      );
    }
    return saved.reverse();
  }, [game, history, plan]);
  const result = useMemo(() => {
    if (!game?.battle) return;
    const fresh =
      action && "events" in action ? lines.filter((l) => action.events.includes(l.source)) : [];
    const current =
      fresh.find((l) => l.impacts.length) ??
      fresh.find((l) => l.source.type !== "turnStarted") ??
      fresh[0];
    const next = game.battle.encounter?.turn;
    const notice =
      action?.kind === "undo"
        ? "已撤销 " + stepName(action.command)
        : action?.kind === "commit"
          ? partyName(game, action.actor) +
            "回合已提交" +
            (next?.type === "hero" ? " · 轮到" + partyName(game, next.actorId) : "")
          : undefined;
    return {
      action,
      notice,
      lines,
      current,
      fast,
      off,
      select(event: GameEvent | undefined) {
        setSelected(event);
        if (event) expire(action);
      },
      impacts: fresh.flatMap((l) => l.impacts),
    };
  }, [action, lines, game, fast, off]);
  return useMemo(
    () =>
      result && {
        ...result,
        selected: lines.find((l) => l.source === selected),
        show: action !== expired,
      },
    [result, selected, lines, action, expired],
  );
}
export type BattleFeedback = NonNullable<ReturnType<typeof useBattleFeedback>>;

export function BattleRecord({ feedback }: { feedback: BattleFeedback }) {
  const { lines, notice, current, action, selected, select } = feedback;
  const [open, expand] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    expand(false);
    select(undefined);
    toggle.current?.focus({ preventScroll: true });
  };
  const latest = current ?? lines[0];
  const badge =
    action?.kind === "undo"
      ? "撤销"
      : latest?.preview
        ? "预演"
        : action?.kind === "commit"
          ? "已提交"
          : latest
            ? "已结算"
            : "待开战";
  const pick = (line: BattleLine) => {
    select(selected === line ? undefined : line.source);
    expand(true);
  };
  useLayoutEffect(() => {
    if (!open || !selected) list.current?.scrollTo(0, 0);
  }, [lines, open, selected]);
  useLayoutEffect(() => {
    if (!selected) return;
    const leave = (event: Event) => {
      if (event.target instanceof Element && !event.target.closest(".battle-record"))
        select(undefined);
    };
    document.addEventListener("pointerdown", leave, true);
    document.addEventListener("focusin", leave, true);
    return () => {
      document.removeEventListener("pointerdown", leave, true);
      document.removeEventListener("focusin", leave, true);
    };
  }, [selected, select]);
  return (
    <section
      className="battle-record"
      aria-label="战斗记录"
      data-open={open}
      data-kind={action?.kind}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="record-head"
        aria-expanded={open}
        aria-label={open ? "收起战斗记录" : "展开战斗记录"}
        onClick={() => (open ? close() : expand(true))}
      >
        <strong>战斗记录</strong>
        <span>{selected ? (selected.preview ? "回看预演" : "回看结算") : badge}</span>
        <b>{open ? "收起 ▾" : "展开 ▴"}</b>
      </button>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {notice ?? (current ? badge + " · " + current.detail : "")}
      </span>
      {!open && notice && <div className="record-notice">{notice}</div>}
      <div className="record-list" ref={list}>
        {open && notice && <div className="record-notice">{notice}</div>}
        {!lines.length && !notice && <div className="record-empty">开战后在此回看行动</div>}
        {(open
          ? lines
          : notice
            ? []
            : latest
              ? [latest, ...lines.filter((l) => l !== latest).slice(0, 2)]
              : []
        ).map((line, i) => (
          <button
            type="button"
            key={lines.length - i}
            aria-pressed={line === selected}
            data-preview={line.preview}
            title={line.detail}
            onClick={() => pick(line)}
          >
            {open && (
              <small>
                第 {line.round} 轮 · {line.preview ? "预演" : "已结算"}
              </small>
            )}
            {!open && i > 0 && <small>{line.preview ? "预演" : "已结算"} </small>}
            <span>{line.summary}</span>
            {open && <em>{line.detail}</em>}
          </button>
        ))}
      </div>
    </section>
  );
}
