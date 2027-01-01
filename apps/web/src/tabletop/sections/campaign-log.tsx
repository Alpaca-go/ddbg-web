import { heroName } from "../../shared/hero-name";
import { useTabletopFormalUi } from "../tabletop-formal-ui-context";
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

/** 只标记界面上实际命中的文字，仍可用别名和步骤查找。 */
function MatchText({ text, needle }: { text: string; needle: string }) {
  if (!needle) return text;
  const lower = text.toLowerCase();
  const parts = [];
  let start = 0;
  for (let i = lower.indexOf(needle); i >= 0; i = lower.indexOf(needle, start)) {
    parts.push(text.slice(start, i), <mark key={i}>{text.slice(i, i + needle.length)}</mark>);
    start = i + needle.length;
  }
  return (
    <>
      {parts}
      {text.slice(start)}
    </>
  );
}

export function CampaignLog({
  events,
  journal,
  describe,
  onClose,
  limit,
  load,
}: {
  events: readonly GameEvent[];
  journal?: import("@ddbg/engine").CampaignJournal | undefined;
  describe: ((event: GameEvent) => string) | undefined;
  onClose: () => void;
  limit: number | undefined;
  load: HistoryLoader | undefined;
}) {
  const [query, setQuery] = useState("");
  const pending = useTabletopFormalUi()?.feedback?.lines.filter((line) => line.preview);
  const [section, selectSection] = useState("");
  const [major, setMajor] = useState(false);
  const [hero, selectHero] = useState("");

  const [history, setHistory] = useState<History>();
  const [shown, setShown] = useState(100);
  const [oldest, setOldest] = useState(false);
  const searchBox = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  const resetPage = () => {
    setShown(100);
    panel.current?.scrollTo(0, 0);
  };
  const clearFilters = () => {
    setQuery("");
    selectSection("");
    selectHero("");
    setMajor(false);
    resetPage();
    searchBox.current?.focus({ preventScroll: true });
  };
  // 旧分支的异步回放不能覆盖读档后或继续行动后的记录。
  const active = history?.source === events ? history : undefined;
  const all = active?.state === "complete" ? active.entries : undefined;
  const crew = [
    ...new Set([
      ...(all?.map((r) => r.event) ?? events).flatMap((e) => [
        ...Object.values(e.heroNames ?? {}),
        ...(e.battleLog?.units.flatMap((u) => (u.hero ? [u.hero] : [])) ?? []),
      ]),
      ...(journal?.losses ?? []).map((l) => l.name),
    ]),
  ].filter(Boolean);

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
      resetPage();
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
          type: event.type,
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
  const stepSearch = /^第?\s*(\d+)\s*步$/.exec(needle);
  const quests = journal?.quests ?? [];
  const deathStep =
    stepSearch && journal?.losses?.find((l) => l.step === Number(stepSearch[1]))?.step;
  const drawn =
    deathStep &&
    all &&
    [...all]
      .reverse()
      .find(
        (e) =>
          e.step !== undefined &&
          e.step <= deathStep &&
          e.event.type === "dungeonUpdated" &&
          e.event.report?.kind === "curioDraw",
      )?.step;
  const first =
    deathStep && drawn && deathStep - drawn <= 6 ? drawn : deathStep ? deathStep - 1 : undefined;
  const lines = index.filter((line) => {
    if (all && section && line.step) {
      const i = Number(section);
      if (line.step <= (quests[i - 1]?.step ?? 0) || line.step > (quests[i]?.step ?? Infinity))
        return false;
    }
    if (hero && !line.text.includes(heroName(hero)) && !line.text.includes(hero)) return false;
    if (
      major &&
      (line.type === "casualtyRemoved" ||
        /洗回对应堆|本战役不可再选|回合结束$/.test(line.text) ||
        !/击败|阵亡|死亡|替补|发疯|死门|心脏病|苦难|回村|首领|战役胜利/.test(line.text))
    )
      return false;
    return (
      !needle ||
      !!(
        first !== undefined &&
        deathStep &&
        line.step &&
        line.step >= first &&
        line.step <= deathStep
      ) ||
      line.search.includes(needle) ||
      line.detailSearch.includes(needle) ||
      !!(stepSearch && line.step === Number(stepSearch[1]))
    );
  });
  if (oldest) lines.reverse();
  const filtered = !!(needle || hero || major || (section && all));
  return (
    <div className="tt-log tt-log--open tt-log--campaign">
      <div ref={panel} className="tt-log__panel" role="region" aria-label="日志抽屉">
        {!events.length ? (
          <div className="log-empty">
            <p>暂无事件记录</p>
            <button type="button" aria-label="关闭日志" onClick={onClose} />
          </div>
        ) : (
          <>
            <header>
              <input
                ref={searchBox}
                autoFocus
                type="search"
                aria-label="搜索战役日志"
                placeholder={
                  all ? "搜索本局全部记录" : limit ? `搜索最近 ${limit} 条` : "搜索战役日志"
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  resetPage();
                }}
              />
              <button type="button" onClick={onClose}>
                关闭
              </button>
              <div className="log-summary">
                <strong aria-live="polite">{lines.length} 条记录</strong>
                <button
                  type="button"
                  title="切换日志顺序"
                  aria-pressed={oldest}
                  onClick={() => {
                    setOldest(!oldest);
                    resetPage();
                  }}
                >
                  {oldest ? "最早在前" : "最新在前"}
                </button>
                <button type="button" disabled={!filtered} onClick={clearFilters}>
                  重置筛选
                </button>
              </div>
            </header>
            <div className="log-range">
              <button
                type="button"
                aria-pressed={major}
                onClick={() => {
                  setMajor(!major);
                  resetPage();
                }}
              >
                {major ? "显示全部事件" : "只看生死与战役事件"}
              </button>
              {crew.length > 0 && (
                <select
                  value={hero}
                  onChange={(e) => {
                    selectHero(e.target.value);
                    resetPage();
                  }}
                  aria-label="按英雄查记录"
                >
                  <option value="">全部英雄</option>
                  {crew.map((h) => (
                    <option key={h} value={h}>
                      {heroName(h)}
                    </option>
                  ))}
                </select>
              )}
              {all && quests.length > 0 && (
                <select
                  value={section}
                  onChange={(e) => {
                    selectSection(e.target.value);
                    resetPage();
                  }}
                  aria-label="按任务查记录"
                >
                  <option value="">全部任务</option>
                  {quests.map((q, i) => (
                    <option value={i} key={i}>
                      {i + 1} · 第 {q.act} 幕 · {q.bossName ?? q.name}
                    </option>
                  ))}
                  <option value={quests.length}>最近一次结算后</option>
                </select>
              )}
              {journal?.losses?.map((l) => (
                <button
                  key={l.step + l.id}
                  onClick={() => {
                    setQuery("第 " + l.step + " 步");
                    selectHero("");
                    setMajor(false);
                    selectSection("");
                    resetPage();
                    if (!all && load) void read();
                  }}
                >
                  {heroName(l.name)}阵亡 · {l.step}
                </button>
              ))}
            </div>
            {(atLimit || !!journal?.losses?.length || !!journal?.quests.length) && (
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
                            selectSection("");
                            resetPage();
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
            {!filtered && !all && !!pending?.length && (
              <section className="record-pending" aria-label="待提交的战斗预演">
                <strong>本回合预演 · 未计入正式记录</strong>
                {pending.map((line, i) => (
                  <p key={i}>{line.detail}</p>
                ))}
              </section>
            )}
            {all && <p>仅回放已执行的命令，不含被拒绝的操作。</p>}
            {active?.state === "failed" && <p role="alert">{active.message}</p>}
            {!lines.length && (
              <p>
                {atLimit && !all
                  ? "近期没有匹配项，尚未搜索更早的记录。"
                  : all && stepSearch && !index.some((l) => l.step === Number(stepSearch[1]))
                    ? "整局记录中该步骤没有事件，可查看相邻步骤。"
                    : "没有匹配的记录。"}
              </p>
            )}
            <ul>
              {lines.slice(0, shown).map((line, i) => (
                <li key={line.i} data-refused={line.refused}>
                  {lines[i - 1]?.group !== line.group && <h4>{line.group}</h4>}
                  {line.step && <small>第 {line.step} 步 · </small>}
                  <MatchText text={line.text} needle={needle} />
                  {line.detail && (
                    <details open={!!needle && !line.search.includes(needle)}>
                      <summary>原始记录与调试详情</summary>
                      <MatchText text={line.detail} needle={needle} />
                    </details>
                  )}
                </li>
              ))}
            </ul>
            {lines.length > shown && (
              <button type="button" onClick={() => setShown((n) => n + 100)}>
                {oldest ? "查看更新记录" : "查看更早记录"}（还有 {lines.length - shown} 条）
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
