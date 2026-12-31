import type { BattleState, Command } from "@ddbg/engine";
import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Aim, battleIntent } from "./battle-intent";
import { TargetForecast } from "./battle-insight";

type Intent = ReturnType<typeof battleIntent>;

/** 只呈现此刻可选的角色与空区，保留在棋盘或站位表查看限制的途径。 */
export function SkillAim({
  battle,
  aim,
  setAim,
  targeting,
  forecast,
  name,
  caption,
  cancel,
  send,
  alternative,
}: {
  battle: BattleState;
  aim: Aim;
  setAim: (aim: Aim) => void;
  targeting: NonNullable<Intent["skill"]>;
  forecast: Intent["board"]["forecast"];
  name: (id: string) => string;
  caption: string;
  cancel: () => void;
  send: (command: Command) => void;
  alternative: ReactNode;
}) {
  const { chosen, self, max, canAdd, emptyAreaIds, canPickUnit, options } = targeting;
  const detail = useRef<HTMLDialogElement>(null);
  const selected = aim.ids.length;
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
  const status = wasted
    ? "含满血目标，实际恢复 0，仍消耗行动"
    : mayFinish
      ? "可能结束战斗 · 未取宝箱 " + chests.map((t) => t.areaId).join("、")
      : (chosen?.reason ??
        (self
          ? "目标为自身"
          : aim.empty
            ? aim.empty + " 区无目标效果，仍消耗行动和技能"
            : selected
              ? canAdd
                ? "已选 " + selected + "/" + max + "，可施放或继续同区多选"
                : max > selected
                  ? "本区无其他可选目标，可施放"
                  : "目标已选，可施放"
              : canPickUnit
                ? emptyAreaIds.length
                  ? "选择亮框角色或合法空区"
                  : "选择亮框角色"
                : emptyAreaIds.length
                  ? "仅可对空区使用，仍消耗行动和技能"
                  : targeting.problem));
  return (
    <div className="skill-aim">
      <div className="skill-preview">
        <span title={caption}>{caption}</span>
        {!!forecast?.length && (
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
      </div>
      {forecast?.length ? (
        <>
          <TargetForecast compact forecast={forecast} battle={battle} name={(e) => name(e.id)} />
          {typeof document !== "undefined" &&
            createPortal(
              <dialog ref={detail} className="forecast-detail" aria-label="试算明细">
                <header>
                  <h2>{caption}</h2>
                  <button type="button" onClick={() => detail.current?.close()}>
                    关闭
                  </button>
                </header>
                <TargetForecast forecast={forecast} battle={battle} name={(e) => name(e.id)} />
              </dialog>,
              document.body,
            )}
        </>
      ) : null}
      <div className="aim-controls">
        {!self && canPickUnit && (
          <select
            aria-label="目标"
            value=""
            onChange={(e) => options.get(e.target.value)?.choose?.()}
          >
            <option value="">{selectedLabel}</option>
            {battle.entities
              .filter((e) => !e.dead && options.get(e.id)?.choose)
              .sort(
                (a, b) =>
                  ["aggressive", "defensive", "ranged", "support"].indexOf(a.stance ?? "") -
                  ["aggressive", "defensive", "ranged", "support"].indexOf(b.stance ?? ""),
              )
              .map((e) => (
                <option key={e.id} value={e.id}>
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
            aria-label="空区域"
            value={aim.empty ?? ""}
            onChange={(e) =>
              setAim(e.target.value ? { ids: [], empty: e.target.value } : { ids: [] })
            }
          >
            <option value="">{selected ? "改选空区域" : "选择空区域"}</option>
            {emptyAreaIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        )}
      </div>
      <p role="status" className={wasted || mayFinish ? "risk-alert" : undefined}>
        {status} {alternative}
      </p>
      <div className="aim-controls">
        <button
          data-confirm-skill
          type="button"
          disabled={!chosen || !!chosen.reason}
          onClick={() => chosen && send(chosen.command)}
        >
          使用技能
        </button>
        <button type="button" onClick={cancel}>
          {selected || aim.empty ? "取消目标" : "取消技能"} Esc
        </button>
      </div>
    </div>
  );
}
