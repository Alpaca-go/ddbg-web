import { useMemo, useRef, useState } from "react";
import type { GameEvent } from "@ddbg/engine";

type Entry = { step?: number; event: GameEvent };
export type HistoryLoader = (
  report: (completed: number, total: number) => void,
) => Promise<readonly Entry[]>;
type History = { source: readonly GameEvent[] } & (
  | { state: "reading"; progress: string }
  | { state: "complete"; entries: readonly Entry[] }
  | { state: "failed"; message: string }
);

/** 保留卡面的英文名和旧输入习惯，别名命中时无需展开内部编号。 */
function aliases(event: GameEvent) {
  const report = event.type === "dungeonUpdated" ? event.report : undefined;
  return [
    ...Object.values(event.heroNames ?? {}),
    ...(event.battleLog?.units.map((unit) => unit.hero) ?? []),
    "face" in event && event.face,
    event.type === "lootResolved" && "face" in event.reward && event.reward.face,
    report?.kind === "hazard" && [report.face, report.paid].join(" "),
    report?.kind === "discard" && report.face,
    report?.kind === "upgrade" && report.building,
    report?.kind === "curioDraw" && report.protected && "torch",
  ]
    .filter(Boolean)
    .join(" ");
}

export function CampaignLog({
  events,
  describe,
  onClose,
  limit,
  load,
}: {
  events: readonly GameEvent[];
  describe: ((event: GameEvent) => string) | undefined;
  onClose: () => void;
  limit: number | undefined;
  load: HistoryLoader | undefined;
}) {
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<History>();
  const [shown, setShown] = useState(100);
  const request = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  // 旧分支的异步回放不能覆盖读档后或继续行动后的记录。
  const active = history?.source === events ? history : undefined;
  const all = active?.state === "complete" ? active.entries : undefined;
  const atLimit = !!limit && events.length >= limit;
  const read = async () => {
    if (!load || active?.state === "reading") return;
    const id = ++request.current;
    const progress = (value: string) => {
      if (id === request.current) setHistory({ source: events, state: "reading", progress: value });
    };
    progress("正在回放…");
    try {
      const entries = await load((done, total) => progress(`回放 ${done} / ${total} 步`));
      if (id !== request.current) return;
      setHistory({ source: events, state: "complete", entries });
      setShown(100);
      panel.current?.scrollTo(0, 0);
    } catch (error) {
      if (id !== request.current) return;
      setHistory({
        source: events,
        state: "failed",
        message: error instanceof Error ? error.message : "全局记录暂时无法读取。",
      });
    }
  };
  const index = useMemo(() => {
    let round: number | undefined;
    const entries: readonly Entry[] = all ?? events.map((event) => ({ event }));
    return entries
      .map(({ event, step }, i) => {
        if ("round" in event) round = event.round;
        if (event.battleLog?.round) round = event.battleLog.round;
        const group =
          round !== undefined
            ? "战斗 · 第 " + round + " 轮"
            : event.type === "lootResolved" || event.type === "lootRevealed"
              ? "战利品"
              : "战役";
        if (event.type === "battleFinished" || event.type === "battleHalted") round = undefined;
        const text = describe?.(event) ?? event.message;
        const detail = [event.detail, text !== event.message && event.message]
          .filter(Boolean)
          .join(" · ");
        const search = [text, aliases(event), step && `第 ${step} 步`]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return {
          group,
          step,
          i,
          refused: event.type === "commandRefused",
          text,
          detail,
          search,
          detailSearch: detail.toLowerCase(),
        };
      })
      .reverse();
  }, [all, events, describe]);
  const needle = query.trim().toLowerCase();
  const lines = needle
    ? index.filter((line) => line.search.includes(needle) || line.detailSearch.includes(needle))
    : index;
  return (
    <div className="tt-log tt-log--open tt-log--campaign">
      <div ref={panel} className="tt-log__panel" role="region" aria-label="日志抽屉">
        {!events.length ? (
          <p>暂无事件记录</p>
        ) : (
          <>
            <header>
              <input
                autoFocus
                type="search"
                aria-label="搜索战役日志"
                placeholder={
                  all ? "搜索本局全部记录" : limit ? `搜索最近 ${limit} 条` : "搜索战役日志"
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShown(100);
                  panel.current?.scrollTo(0, 0);
                }}
              />
              <button type="button" onClick={onClose}>
                关闭
              </button>
            </header>
            <p aria-live="polite">{lines.length} 条记录 · 最新在前</p>
            {atLimit && (
              <div className="log-range">
                <span>{all ? `整局回放 · 共 ${all.length} 条` : `最近 ${limit} 条`}</span>
                {load && (
                  <button
                    type="button"
                    aria-disabled={active?.state === "reading"}
                    aria-busy={active?.state === "reading"}
                    onClick={
                      all
                        ? () => {
                            setHistory(undefined);
                            setShown(100);
                          }
                        : read
                    }
                  >
                    {all
                      ? "返回近期记录"
                      : active?.state === "reading"
                        ? active.progress
                        : "加载整局记录"}
                  </button>
                )}
              </div>
            )}
            {all && <p>仅回放已执行的命令，不含被拒绝的操作。</p>}
            {active?.state === "failed" && <p role="alert">{active.message}</p>}
            {!lines.length && (
              <p>{atLimit && !all ? "近期没有匹配项，尚未搜索更早的记录。" : "没有匹配的记录。"}</p>
            )}
            <ul>
              {lines.slice(0, shown).map((line, i) => (
                <li key={line.i} data-refused={line.refused}>
                  {lines[i - 1]?.group !== line.group && <h4>{line.group}</h4>}
                  {line.step && <small>第 {line.step} 步 · </small>}
                  {line.text}
                  {line.detail && (
                    <details open={!!needle && !line.search.includes(needle)}>
                      <summary>查看记录详情</summary>
                      {line.detail}
                    </details>
                  )}
                </li>
              ))}
            </ul>
            {lines.length > shown && (
              <button type="button" onClick={() => setShown((n) => n + 100)}>
                查看更早记录（还有 {lines.length - shown} 条）
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
