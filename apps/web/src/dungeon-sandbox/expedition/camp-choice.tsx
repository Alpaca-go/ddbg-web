import { useState } from "react";
import type { DungeonDispatch } from "../view-props";
import { byStance } from "../../shared/party-order";
import { readCampPlan, type GameState, type PendingChoice } from "@ddbg/engine";
import { partyName } from "../../shared/hero-name";

export function CampChoice({
  game,
  choice,
  choose,
  dispatch,
}: {
  game: GameState;
  choice: PendingChoice;
  choose: (id: string) => void;
  dispatch: DungeonDispatch;
}) {
  const d = game.dungeon!;
  const [picks, setPicks] = useState<string[]>([]);
  const counts = (id: string) => picks.filter((p) => p === id).length;
  const plan = readCampPlan(d, picks);
  if (!plan || !plan.mode)
    return (
      <div className="camp-start">
        {plan && <p>营火 · 可分配 {plan.total} 点。全员同意后开始分配，分配完成才会恢复。</p>}
        {choice.options.map((o) => (
          <button type="button" key={o.id} onClick={() => choose(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    );
  const budget = plan.total - plan.spent;
  const actor = plan.heroes.find((h) => h.id === choice.actorId);
  const available = actor ? plan.total / 4 - actor.heal - actor.stress : budget;
  const overflow =
    available > 0 &&
    plan.heroes.every(
      (a, i) =>
        (actor && a.id !== actor.id) || (a.afterLife === d.heroes[i]?.life && a.afterStress === 0),
    );
  const surplus = overflow ? choice.options.find((o) => o.id.startsWith("stress:")) : undefined;
  function control(
    optionId: string,
    label: string,
    missing: number,
    who: string,
    assigned: number,
  ) {
    const full = missing <= 0;
    const bulk = Math.min(available, missing);
    const append = (n: number) => {
      if (full && !window.confirm(who + "的" + label + "当前没有主要收益，仍要分配吗？")) return;
      setPicks([...picks, ...Array<string>(n).fill(optionId)]);
    };
    return (
      <>
        <button
          type="button"
          aria-label={who + "撤回1点" + label}
          disabled={!counts(optionId)}
          onClick={() => setPicks(picks.filter((_, i) => i !== picks.lastIndexOf(optionId)))}
        >
          −
        </button>
        <small>
          {label} <strong>{assigned}</strong>
        </small>
        <button
          type="button"
          disabled={!available}
          aria-label={who + "分配1点" + label}
          onClick={() => append(1)}
        >
          +1{full ? "（无收益）" : ""}
        </button>
        {bulk > 1 && (
          <button
            type="button"
            aria-label={who + "分配" + bulk + "点" + label}
            onClick={() => append(bulk)}
          >
            +{bulk}
          </button>
        )}
      </>
    );
  }
  return (
    <section className="camp-choice" aria-label="营火分配">
      <header>
        <strong>{plan.mode === "equal" ? "各自分配" : "共同分配"}</strong>
        <progress value={plan.spent} max={plan.total} aria-label="已分配休息点" />
        <span>
          全队已分 {plan.spent}/{plan.total} ·{" "}
          <strong>
            {actor && partyName(game, actor.id)}剩余 {available} 点
          </strong>
        </span>
      </header>
      {byStance(d.heroes).map((h) => {
        const i = d.heroes.indexOf(h);
        const allocation = plan.heroes[i]!;

        const heal = choice.options.find((o) => o.id === "heal:" + i);
        const stress = choice.options.find((o) => o.id === "stress:" + i);
        const name = partyName(game, h.id);
        const hp =
          h.life === undefined || h.wounds === undefined ? "—" : Math.max(0, h.life - h.wounds);
        return (
          <div
            key={h.id}
            data-current={choice.actorId === h.id}
            data-available={!!heal || !!stress}
          >
            <b>{name}</b>
            <span className="camp-outcome">
              生命 {hp} → {allocation.afterLife ?? "—"}/{h.life ?? "—"} · 压力 {h.stress} →{" "}
              {allocation.afterStress}
            </span>
            <div>
              <div className="point-controls">
                {heal ? (
                  control(
                    heal.id,
                    "治疗",
                    (h.life ?? 0) - (allocation.afterLife ?? 0),
                    name,
                    allocation.heal,
                  )
                ) : (
                  <small>治疗 {allocation.heal}</small>
                )}
              </div>
              <div className="point-controls">
                {stress ? (
                  control(stress.id, "减压", allocation.afterStress, name, allocation.stress)
                ) : (
                  <small>减压 {allocation.stress}</small>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <footer>
        {surplus && (
          <button
            type="button"
            onClick={() => setPicks([...picks, ...Array<string>(available).fill(surplus.id)])}
          >
            余下 {available} 点无收益 · 全部分给
            {partyName(game, d.heroes[Number(surplus.id.split(":")[1])]!.id)}减压（可撤回）
          </button>
        )}
        <button type="button" disabled={!picks.length} onClick={() => setPicks([])}>
          重分
        </button>
        <button
          type="button"
          className="camp-confirm"
          disabled={!picks.length || available !== 0}
          onClick={() => {
            dispatch(
              { type: "resolveChoice", choiceId: choice.id, optionId: picks[0]! },
              { camp: picks },
            );
          }}
        >
          {plan.mode === "equal" && budget
            ? "确认本人的分配"
            : d.darkest?.excavation?.stage === "rest"
              ? "确认免费恢复"
              : "确认恢复并弃柴火"}
        </button>{" "}
        {available > 0 && <>还需分配 {available} 点</>}
      </footer>
      <p>确认前可撤回，刷新会清空未确认的分配。未计可选饰品。</p>
    </section>
  );
}
