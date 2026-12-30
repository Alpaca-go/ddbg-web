import { readCampPlan, type GameState, type PendingChoice } from "@ddbg/engine";
import { partyName } from "../../shared/hero-name";

export function CampChoice({
  game,
  choice,
  choose,
}: {
  game: GameState;
  choice: PendingChoice;
  choose: (id: string) => void;
}) {
  const d = game.dungeon!;
  const plan = readCampPlan(d);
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
  return (
    <section className="camp-choice" aria-label="营火分配">
      <header>
        <strong>{plan.mode === "equal" ? "各自分配" : "共同分配"}</strong>
        <progress value={plan.spent} max={plan.total} aria-label="已分配休息点" />
        <span>
          {plan.spent}/{plan.total}
        </span>
      </header>
      {plan.heroes.map((allocation, i) => {
        const h = d.heroes[i]!;
        const heal = choice.options.find((o) => o.id === "heal:" + i);
        const stress = choice.options.find((o) => o.id === "stress:" + i);
        const name = partyName(game, h.id);
        const hp =
          h.life === undefined || h.wounds === undefined ? "—" : Math.max(0, h.life - h.wounds);
        return (
          <div key={h.id} data-current={choice.actorId === h.id}>
            <b>{name}</b>
            <span>
              生命 {hp} → {allocation.afterLife ?? "—"}/{h.life ?? "—"} · 压力 {h.stress} →{" "}
              {allocation.afterStress}
            </span>
            <div>
              {heal && (
                <button
                  type="button"
                  aria-label={name + "分配1点治疗"}
                  onClick={() => choose(heal.id)}
                >
                  治疗 +1
                </button>
              )}
              <small>已分 {allocation.heal}</small>
              {stress && (
                <button
                  type="button"
                  aria-label={name + "分配1点减压"}
                  onClick={() => choose(stress.id)}
                >
                  减压 +1
                </button>
              )}
              <small>已分 {allocation.stress}</small>
            </div>
          </div>
        );
      })}
      <p>预览按已分配点数和被动效果计算，未计可选饰品。分完后结算并弃柴火。</p>
    </section>
  );
}

export function CurioSupplies({ game, choice }: { game: GameState; choice: PendingChoice }) {
  const d = game.dungeon!;
  const draw =
    choice.id.startsWith("dungeon-room-curio-draw:") ||
    (choice.id.startsWith("dungeon-hazard:") &&
      d.exploration?.rolls?.some(
        (r) => r.face === "curio" && !r.resolved && choice.id.endsWith(":" + r.id),
      ));
  if (!draw) return null;
  const usable = choice.options.filter((o) => o.id.startsWith("use:"));
  return (
    <aside className="curio-choice" aria-label="奇物抽牌前补给">
      <b>火把 {usable.length} 份</b>
      <p>
        {usable.length
          ? "抽牌前消耗 1 份可忽略这张奇物的负面效果。正面效果照常结算，不增加光照。"
          : "本次没有可用火把。"}
        抽牌后不能补用。
      </p>
    </aside>
  );
}
