import type { GameEvent, GameState } from "@ddbg/engine";
import { partyName, playerText } from "../../shared/hero-name";
import { provisionLabels } from "../../shared/provision-labels";
import { explorationFaces } from "../labels";

type Result = Extract<
  NonNullable<GameEvent["explorationStep"]>,
  { kind: "resolved" }
>["results"][number];
const sign = (v: number) => (v > 0 ? "+" + v : String(v));
function outcome(r: Result) {
  const words = [
    r.trap && { crit: "暴击", hit: "命中", miss: "闪避", cancelled: "中止" }[r.trap.outcome],
    r.paid && provisionLabels[r.paid] + " −1",
    r.curio?.card,
    r.wounds ? "生命 " + sign(-r.wounds) : "",
    r.stress ? "压力 " + sign(r.stress) : "",
    r.light ? "光照 " + sign(r.light) : "",
  ];
  return words.filter(Boolean).join(" · ") || (r.face === "blank" ? "平安" : "已处理");
}
export function journeyResults(events: readonly GameEvent[]) {
  const results = new Map<string, Result>();
  let route: { from: string; to: string } | undefined;
  for (const e of events) {
    const step = e.explorationStep;
    if (!step) continue;
    if (step.kind === "start" || route?.from !== step.from || route?.to !== step.to)
      results.clear();
    route = step;
    if (step.kind === "resolved") for (const r of step.results) results.set(r.id, r);
  }
  return { route, results };
}
export function rollReceipt(game: GameState, r: Result) {
  const short = outcome(r);
  const text = [
    r.trap && "d10 " + r.trap.roll,
    short,
    r.curio?.prevented ? "火把抵消 " + r.curio.prevented + " 项" : "",
    r.curio?.acquisition && playerText(game, r.curio.acquisition),
  ]
    .filter(Boolean)
    .join(" · ");
  return { short, text };
}
export function JourneyRecap({ game, events }: { game: GameState; events: readonly GameEvent[] }) {
  const { route, results } = journeyResults(events);
  const d = game.dungeon!;
  if (
    !route ||
    !results.size ||
    d.position !== route.to ||
    d.exploration?.rolls?.some((r) => !r.resolved)
  )
    return null;
  const list = [...results.values()];
  const total = (key: "stress" | "wounds" | "light") => list.reduce((n, r) => n + r[key], 0);
  const cost = list.filter((r) => r.paid).length;
  const summary = [
    cost && "消耗补给 " + cost + " 份",
    total("wounds") && "生命 " + sign(-total("wounds")),
    total("stress") && "压力 " + sign(total("stress")),
    total("light") && "光照 " + sign(total("light")),
  ].filter(Boolean);
  return (
    <details
      className="journey-recap"
      onToggle={(e) => {
        if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: "nearest" });
      }}
    >
      <summary>
        {route.from} → {route.to} · 本段回顾 {summary.join(" · ")}
      </summary>
      {list.map((r) => (
        <p key={r.id}>
          {partyName(game, r.heroId)} · {explorationFaces[r.face]} · {rollReceipt(game, r).text}
        </p>
      ))}
    </details>
  );
}
