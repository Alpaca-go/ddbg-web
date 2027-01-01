import { partyName } from "../../shared/hero-name";
import { dungeonThreatHint } from "./threat-brief";
import {
  passiveStress,
  stagecoachRoster,
  explorationCost,
  forwardDestinations,
  isQuestProvisionId,
  readCampPlan,
  type DungeonState,
  type GameState,
  type PendingChoice,
} from "@ddbg/engine";
import { questObjectiveProgressLine } from "../../shared/quest-objective-line";
import { roomKindLabels } from "../labels";
import { CampaignIcon } from "../../card-art/campaign-art";
import { provisionLabels } from "../../shared/provision-labels";
import { ProvisionIcon } from "../../card-art/provision-icon";
import { supplyFaces, supplyUses } from "../../shared/provision-groups";
import { hazardSupply } from "../../shared/dungeon-choice-actor";

const knownRisk: Record<keyof typeof roomKindLabels, string> = {
  empty: "通常可直接清理",
  trap: "进入时结算陷阱",
  dark: "进入时结算黑暗房",
  curio: "奇物交互 · 留意守卫",
  lair: "进入后战斗",
  treasure: "需击败守卫才能取得宝藏",
  objective: "核对当前任务的目标与守卫",
};

/** 先判断公开性。未知房间不传出种类、规则文案、图标或隐藏属性。 */
export function publicSite(d: DungeonState, id: string) {
  const room = d.rooms.find((r) => r.id === id);
  if (!room) {
    const node = d.layout.nodes.find((n) => n.id === id);
    if (node?.kind === "dot")
      return { state: "passage", label: "灰点", hint: "长走廊分段，不能在此侦察" };
    if (node?.kind === "start")
      return { state: "start", label: "起点", hint: "可从这里选择下一段路线" };
    return { state: "unknown", label: "未揭示", hint: "抵达后揭示" };
  }
  if (!room.revealed) return { state: "unknown", label: "未揭示", hint: "房间类型未知" };
  if (room.cleared) return { state: "cleared", label: "已清理", hint: "已完成房间结算" };
  const visited = d.position === id || d.visited?.includes(id);
  const dig = d.darkest && room.kind === "empty";
  return {
    state: visited ? "visited" : "revealed",
    label: dig ? "挖掘点" : roomKindLabels[room.kind],
    hint: dig
      ? "按最暗任务处理挖掘"
      : room.kind === "trap" && d.explorationSetup
        ? "每人分配 " + d.explorationSetup.dungeonLevel + " 点伤口或压力，工具无效，再进仍触发"
        : knownRisk[room.kind],
  };
}
export function pressureRisk(d: DungeonState, h: DungeonState["heroes"][number], cost: number) {
  const effect = passiveStress(h, cost, d.explorationSetup?.light ?? 5);
  const stress = Math.min(10, h.stress + effect.amount);
  const extra = effect.wounds.reduce((a, n) => a + n, 0);
  return {
    stress,
    extra,
    label:
      stress < 10
        ? ""
        : h.resolveCardId
          ? "已有意志卡 · 心脏病致死"
          : h.resolveTested
            ? "达到压力上限"
            : "需意志检定",
  };
}
function routeFacts(d: DungeonState, id: string, back = false) {
  const site = publicSite(d, id);
  const cost = explorationCost(d, id);
  const exits = d.layout.edges
    .flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
    .filter((id) => id !== d.position);
  const route = exits.length
    ? "另连 " +
      exits.length +
      " 点 · " +
      exits.map((id) => id + ((d.visited ?? []).includes(id) ? "（走过）" : "")).join("、")
    : "尽头，原路返回";
  const effort = back
    ? "全员基础压力 +1 · 不掷骰"
    : cost.immediate
      ? "已揭示巢穴 · 直接进入"
      : "探索骰每人 " + cost.dicePerHero + " 颗";

  return { site, effort, route };
}

/** 与确认页只读同一份公开路线信息。 */
export function RouteSummary({ d }: { d: DungeonState }) {
  const routes = forwardDestinations(d);
  if (!routes.length) return <p>没有可探索的新走廊。</p>;
  const room = d.layout.nodes.find((n) => n.id === d.position)?.kind === "room";
  return (
    <section className="route-summary" aria-label="下一段探索">
      {routes.map((id) => {
        const { site, effort } = routeFacts(d, id);
        return (
          <div key={id} data-visibility={site.state}>
            <b>
              {d.position} → {id} · {site.label}
            </b>
            <span>{effort}</span>
            <small>{site.hint}</small>
          </div>
        );
      })}
      {(d.scoutBonus || room) && (
        <p>{d.scoutBonus ? "已获侦察减骰。" : "侦察前先确认压力消耗。"}</p>
      )}
    </section>
  );
}

export function RouteOptions({
  preview,
  d,
  choice,
  choose,
}: {
  d: DungeonState;
  preview?: { selected: string | null; select: (id: string) => void };
  choice: PendingChoice;
  choose: (id: string) => void;
}) {
  const back = choice.id.startsWith("dungeon-backtrack:");
  return (
    <div className="route-options">
      {back &&
        d.heroes
          .filter((h) => !h.dead)
          .map((h) => {
            const risk = pressureRisk(d, h, 1);
            return (
              (risk.label || risk.extra > 0) && (
                <strong key={h.id} className="estate-risk" role="alert">
                  {partyName({ dungeon: d }, h.id)} · 压力 {h.stress} → {risk.stress}{" "}
                  {risk.extra > 0 ? " · 追加伤口 " + risk.extra : ""} {risk.label}
                  。可取消返回，先检查药水与休息。
                </strong>
              )
            );
          })}
      {choice.options.map((o) => {
        const node = d.layout.nodes.find((n) => n.id === o.id);
        if (!node)
          return (
            <button key={o.id} type="button" onClick={() => choose(o.id)}>
              {o.label}
            </button>
          );
        const { site, route, effort } = routeFacts(d, o.id, back);
        return (
          <button
            key={o.id}
            type="button"
            data-site-state={site.state}
            aria-label={preview ? "预览路线至 " + o.id : o.label}
            aria-pressed={preview ? preview.selected === o.id : undefined}
            aria-description={site.label + " · " + effort + " · " + route + " · " + site.hint}
            onClick={() => (preview ? preview.select(o.id) : choose(o.id))}
          >
            <b>
              {d.position} → {o.id} · {site.label}
            </b>
            <span>{effort}</span>
            <small>
              {site.state === "visited"
                ? "已到访 · "
                : site.state === "revealed"
                  ? "已揭示 · "
                  : ""}
              {site.hint} · {route}
            </small>
          </button>
        );
      })}
    </div>
  );
}

export function ExplorationStock({ d, active }: { d: DungeonState; active?: string | undefined }) {
  const supply = d.explorationSetup?.provisions ?? [];
  const questItems = supply.filter((p) => isQuestProvisionId(p.id)).length;
  const rest = d.darkest?.excavation?.originalRest ?? d.rest;
  const camp = readCampPlan(d);
  const firewood = rest?.used
    ? "已弃"
    : d.darkest?.excavation
      ? "挖掘中"
      : camp
        ? camp.total + " 点"
        : "无";
  return (
    <div aria-label="探索补给" className="exploration-stock">
      {supplyFaces.map((id) => {
        const label = provisionLabels[id];
        const count = supply.filter((p) => p.face === id && !isQuestProvisionId(p.id)).length;
        return (
          <span
            key={id}
            data-empty={count === 0}
            data-supply={id}
            data-relevant={active && hazardSupply(active) === id}
            title={supplyUses[id]}
          >
            <ProvisionIcon face={id} />
            {id === "tool" ? "工具" : label} <b>{count}</b>
          </span>
        );
      })}
      {questItems > 0 && (
        <span>
          <ProvisionIcon face="potion" />
          任务药水 <b>{questItems}</b>
        </span>
      )}
      <span data-testid="tabletop-firewood">
        柴火 <b>{firewood}</b>
      </span>
    </div>
  );
}

export function ExpeditionLedger({ game, openQuest }: { game: GameState; openQuest: () => void }) {
  const d = game.dungeon!;
  const objective = questObjectiveProgressLine(game);
  const threat = dungeonThreatHint(d);
  const details =
    objective
      .split(" · ")
      .slice(1)
      .filter((part) => part !== d.gold + " 金")
      .join(" · ") || objective;
  return (
    <div className="expedition-ledger">
      <button type="button" onClick={openQuest} aria-label="查看当前任务目标" title={objective}>
        <CampaignIcon name="map" />
        <span data-testid="tabletop-quest-progress">{details.replace("首领已击败 · ", "")}</span>
        <b>任务卡 ›</b>
      </button>
      {!d.finalFormSequence && stagecoachRoster(game)?.remaining === 0 && (
        <strong className="estate-risk">驿站已无替补 · 再有人阵亡将无法补齐队伍</strong>
      )}
      {threat && (
        <small className="map-threat" title={threat}>
          迫近威胁 · {threat}
        </small>
      )}
      <ExplorationStock d={d} />
    </div>
  );
}
