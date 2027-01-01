import type { BattleState, Command, HeroSkillCardView } from "@ddbg/engine";
import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Aim, battleIntent } from "./battle-intent";
import { TargetForecast, TokenFace, monsterNumbers, rosterUnits } from "./battle-insight";
import { SkillStats } from "./skill-stats";

type Intent = ReturnType<typeof battleIntent>;

/** 只呈现此刻可选的角色与空区，保留在棋盘或站位表查看限制的途径。 */
export function SkillAim({
  battle,
  aim,
  setAim,
  onPreview,
  targeting,
  forecast,
  name,
  caption,
  skill,
  back,
  cancel,
  send,
  alternative,
}: {
  battle: BattleState;
  aim: Aim;
  onPreview?: (id?: string) => void;
  setAim: (aim: Aim) => void;
  targeting: NonNullable<Intent["skill"]>;
  forecast: Intent["board"]["forecast"];
  name: (id: string) => string;
  caption: string;
  skill: HeroSkillCardView;
  back: boolean;
  cancel: () => void;
  send: (command: Command) => void;
  alternative: ReactNode;
}) {
  const { chosen, self, max, canAdd, emptyAreaIds, canPickUnit, options } = targeting;
  const detail = useRef<HTMLDialogElement>(null);
  const selected = aim.ids.length;
  const numbers = monsterNumbers(battle.entities);
  const roster = rosterUnits(battle.entities);
  const candidates = roster.filter((e) => options.get(e.id)?.choose);
  const rank = new Map(roster.map((e, i) => [e.id, i]));
  const ordered = forecast
    ?.slice()
    .sort(
      (a, b) => (rank.get(a.targetId) ?? roster.length) - (rank.get(b.targetId) ?? roster.length),
    );
  const hasForecast = !!forecast?.length;
  const waiting = !chosen && !self && canPickUnit && !selected && !aim.empty;

  const selectedLabel =
    selected > 1
      ? `已选 ${selected} 名 · ${aim.ids.map((id) => name(id).split(" · ")[0]).join("、")} 号`
      : selected
        ? "已选 " + aim.ids.map(name).join("、")
        : max > 1
          ? "选择同区角色（最多 " + max + " 名）"
          : "选择目标";
  const wasted = forecast?.some(
    (f) =>
      f.effect === "heal" && battle.entities.some((e) => e.id === f.targetId && e.wounds === 0),
  );
  const chests = battle.loot?.placed ?? [];
  const lastEnemies = battle.entities.filter((e) => e.side === "monster" && !e.dead);
  const mayFinish =
    chests.length > 0 &&
    lastEnemies.length > 0 &&
    lastEnemies.every((e) =>
      forecast?.some(
        (f) =>
          f.targetId === e.id &&
          f.effect === "damage" &&
          Object.values(f.remaining).some((values) => values.includes(0)),
      ),
    );
  const attack = forecast?.length && forecast.every((f) => f.effect === "damage");
  const confirmation = aim.empty
    ? "向 " + aim.empty + " 空放 · 消耗 1 行动"
    : !chosen || chosen.reason
      ? "使用技能"
      : self
        ? "对自己使用技能"
        : attack
          ? "攻击 " + selected + " 个目标"
          : "使用技能 · " + selected + " 个目标";
  const status = wasted
    ? "含满血目标，实际恢复 0，仍消耗行动"
    : mayFinish
      ? "可能结束战斗 · 未取宝箱 " + chests.map((t) => t.areaId).join("、")
      : (chosen?.reason ??
        (self
          ? "目标为自身"
          : aim.empty
            ? aim.empty + " 区没有目标，仍会消耗行动和技能"
            : selected
              ? canAdd
                ? "已选 " + selected + "/" + max + "，可施放或继续同区多选"
                : max > selected
                  ? "本区无其他可选目标，可施放"
                  : "目标已选，可施放"
              : canPickUnit
                ? "选择亮框角色"
                : emptyAreaIds.length
                  ? "仅可对空区使用，仍消耗行动和技能"
                  : targeting.problem));
  return (
    <div className="skill-aim">
      <SkillStats skill={skill} back={back} compact={hasForecast || !!aim.empty} />
      {ordered?.length ? (
        <>
          <TargetForecast compact forecast={ordered} battle={battle} name={(e) => name(e.id)} />
          {typeof document !== "undefined" &&
            createPortal(
              <dialog ref={detail} className="forecast-detail" aria-label="试算明细">
                <header>
                  <h2>{caption}</h2>
                  <button type="button" onClick={() => detail.current?.close()}>
                    关闭
                  </button>
                </header>
                <TargetForecast forecast={ordered} battle={battle} name={(e) => name(e.id)} />
              </dialog>,
              document.body,
            )}
        </>
      ) : aim.empty ? (
        <p role="alert" className="risk-alert">
          {status}
        </p>
      ) : null}
      <div className="target-heading">
        <strong>
          {self
            ? "目标 · 自身"
            : aim.empty
              ? "空放 · " + aim.empty
              : "选择目标 " + selected + "/" + max}
        </strong>
        {hasForecast && (
          <button
            type="button"
            className="open-forecast"
            aria-haspopup="dialog"
            title="查看各目标的生命、命中和效果，未计可选饰品与后续结算"
            onClick={() => detail.current?.showModal()}
          >
            试算明细
          </button>
        )}

        {!self && canPickUnit && (
          <select
            aria-label="目标"
            title={
              candidates.length > 2
                ? selectedLabel + " · 展开全部 " + candidates.length + " 个目标"
                : selectedLabel
            }
            value=""
            onChange={(e) => options.get(e.target.value)?.choose?.()}
          >
            <option value="">{candidates.length > 2 ? "全部 " + candidates.length : "列表"}</option>
            {candidates.map((e) => (
              <option key={e.id} value={e.id}>
                {options.get(e.id)?.areaChoice === "replace" && "切换区域 · 替换 "}
                {options.get(e.id)?.selected ? "取消 " : ""}
                {name(e.id)} · {e.areaId}
                {e.side === "hero" && e.life !== undefined
                  ? " · " + (e.life - e.wounds) + "/" + e.life
                  : ""}
              </option>
            ))}
          </select>
        )}
        {emptyAreaIds.length > 0 && (
          <select
            aria-label="空放技能至空区域"
            className="empty-cast"
            value={aim.empty ?? ""}
            onChange={(e) =>
              setAim(e.target.value ? { ids: [], empty: e.target.value } : { ids: [] })
            }
          >
            <option value="">{selected ? "改为空放" : "空放技能"}</option>
            {emptyAreaIds.map((id) => (
              <option key={id} value={id}>
                {id} · 空放
              </option>
            ))}
          </select>
        )}
      </div>
      {max > 1 && !aim.empty && !self && (
        <small role="status" className="area-choice-note">
          同区多选 ·{" "}
          {selected
            ? candidates.some((e) => options.get(e.id)?.areaChoice === "replace")
              ? "切换区域将替换已选目标"
              : canAdd
                ? "亮框可追加"
                : "可确认施放"
            : "每次只能选择一个区域"}
        </small>
      )}
      {candidates.length > 0 && (
        <div
          className="target-choices"
          data-allies={candidates.every((e) => e.side === "hero")}
          role="group"
          aria-label="候选目标"
        >
          {candidates.map((e) => {
            const pick = options.get(e.id)!;
            const number = numbers.get(e.id);
            const title = name(e.id);
            return (
              <button
                type="button"
                key={e.id}
                aria-pressed={!!pick.selected}
                aria-label={"选择目标 · " + title}
                data-area-choice={pick.areaChoice}
                title={
                  title +
                  " · 区域 " +
                  e.areaId +
                  (pick.areaChoice === "replace" ? " · 切换区域将替换已选目标" : "")
                }
                onMouseEnter={() => onPreview?.(e.id)}
                onMouseLeave={() => onPreview?.()}
                onFocus={() => onPreview?.(e.id)}
                onBlur={() => onPreview?.()}
                onClick={pick.choose}
              >
                <TokenFace e={e} fallback={number ? String(number) : title.slice(0, 1)} />
                {number !== undefined && <b>{number}</b>}
                <span className="target-name">
                  {number ? title.replace(/^(棋子 )?\d+ · /, "") : title}
                </span>
                {pick.selected && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
      {!aim.empty && (
        <p
          role="status"
          className={
            wasted || mayFinish
              ? "risk-alert"
              : canPickUnit && !alternative && !chosen?.reason
                ? "sr-only"
                : "aim-hint"
          }
        >
          {status} {alternative}
        </p>
      )}
      <div className="cast-controls">
        <button type="button" onClick={cancel}>
          {selected || aim.empty ? "取消目标" : "取消技能"} Esc
        </button>
        <button
          data-confirm-skill
          data-empty-cast={!!aim.empty}
          type="button"
          disabled={!chosen || !!chosen.reason}
          title={!chosen || chosen.reason ? status : undefined}
          onClick={() => chosen && send(chosen.command)}
        >
          {waiting ? "请先选择目标" : confirmation}
        </button>
      </div>
    </div>
  );
}
