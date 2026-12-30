import {
  explorationCost,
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
    hint: dig ? "按最暗任务处理挖掘" : knownRisk[room.kind],
  };
}
export function RouteOptions({
  d,
  choice,
  choose,
}: {
  d: DungeonState;
  choice: PendingChoice;
  choose: (id: string) => void;
}) {
  const back = choice.id.startsWith("dungeon-backtrack:");
  return (
    <div className="route-options">
      {choice.options.map((o) => {
        const node = d.layout.nodes.find((n) => n.id === o.id);
        if (!node)
          return (
            <button key={o.id} type="button" onClick={() => choose(o.id)}>
              {o.label}
            </button>
          );
        const site = publicSite(d, o.id);
        const cost = explorationCost(d, o.id);
        const effort = back
          ? "全员基础压力 +1 · 不掷骰"
          : cost.immediate
            ? "已揭示巢穴 · 直接进入"
            : "探索骰每人 " + cost.dicePerHero + " 颗";
        return (
          <button
            key={o.id}
            type="button"
            data-site-state={site.state}
            aria-label={o.label}
            aria-description={site.label + " · " + effort + " · " + site.hint}
            onClick={() => choose(o.id)}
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
              {site.hint}
            </small>
          </button>
        );
      })}
    </div>
  );
}

export function ExpeditionLedger({ game, openQuest }: { game: GameState; openQuest: () => void }) {
  const d = game.dungeon!;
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
  const objective = questObjectiveProgressLine(game);
  const details = objective.split(" · ").slice(1).join(" · ") || objective;
  return (
    <div className="expedition-ledger">
      <button type="button" onClick={openQuest} aria-label="查看当前任务目标" title={objective}>
        <CampaignIcon name="map" />
        <span>{details}</span>
        <b>任务卡 ›</b>
      </button>
      <div aria-label="探索补给">
        {supplyFaces.map((id) => {
          const label = provisionLabels[id];
          const count = supply.filter((p) => p.face === id && !isQuestProvisionId(p.id)).length;
          return (
            <span key={id} data-empty={count === 0} title={supplyUses[id]}>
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
        <span>
          柴火 <b>{firewood}</b>
        </span>
      </div>
    </div>
  );
}
