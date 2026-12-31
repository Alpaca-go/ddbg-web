import { lookupDiseaseRule } from "../shared/card-rule-catalog";
import type { BattleState, monsterForecast } from "@ddbg/engine";
import { heroName } from "../shared/hero-name";
import { formatStatusStackLabel } from "../shared/semantic-icon-badge";
import type { UnitChanges } from "./unit-changes";
type Context = { battle: BattleState; name: (id: string) => string };
export function IncomingAttack({
  battle,
  rows,
  name,
  prepareSupplies,
}: Context & {
  rows: ReturnType<typeof monsterForecast>;
  prepareSupplies?: ((id: string) => void) | undefined;
}) {
  if (!rows.some((r) => r.estimate)) return null;
  return (
    <div className="incoming-attack">
      {rows.map(({ id, estimate: f }) => {
        const h = battle.entities.find((e) => e.id === id);
        if (!h || !f) return null;
        const hp = h.life === undefined ? undefined : Math.max(0, h.life - h.wounds);
        const max = Math.max(0, ...f.normal, ...f.critical);
        const linked = f.followUps ?? [];
        const extra =
          linked.reduce((n, s) => n + s.extra, 0) + (max > 0 ? (f.damageBonus ?? 0) : 0);
        const disease = h.diseaseId && lookupDiseaseRule(h.diseaseId)?.name;
        const danger = hp !== undefined && max + extra > 0 && hp <= max + extra;
        const effects = [
          ...f.statuses.map((s) => formatStatusStackLabel({ ...s, remaining: s.duration })),
          ...linked.map(
            (s) =>
              (s.kind === "bleed" ? "流血" : "腐蚀") +
              "生效时 " +
              (disease ?? "疾病") +
              " 另加 " +
              s.extra +
              " 创伤",
          ),
          f.damageBonus && max > 0 && "受伤后特性另加 " + f.damageBonus + " 创伤",
          f.disease && "疾病",
          f.shuffle && "位移",
          f.stress && "压力上升",
        ].filter(Boolean);
        return (
          <div key={id} data-risk={danger}>
            {prepareSupplies && h.side === "hero" && (
              <button
                type="button"
                aria-label={"为" + heroName(name(id)) + "选择补给"}
                onClick={() => prepareSupplies(id)}
              >
                选补给
              </button>
            )}
            <strong>
              {heroName(name(id))}
              {hp !== undefined && " · 生命 " + hp + "/" + h.life}
            </strong>{" "}
            · {f.total === 10 ? "命中 " + f.hits * 10 + "%" : "无需掷骰"}
            {f.normal.length > 0 && " · 普通伤口 " + f.normal.join("/")}
            {f.critical.length > 0 && " · 暴击伤口 " + f.critical.join("/")}
            {danger && <b>{hp === 0 ? " · 再受伤掷死门骰" : " · 可能进入死门"}</b>}
            {effects.length > 0 && " · 可能附加 " + effects.join("、")}
          </div>
        );
      })}
      <small>按当前状态估算，直接伤害与额外创伤分列，未计可选饰品及其他连锁</small>
    </div>
  );
}
export function PartyImpact({
  changes,
  battle,
  name,
}: Context & { changes: UnitChanges | undefined }) {
  const heroes = battle.entities.filter((e) => e.side === "hero" && !e.dead);
  const raised = heroes.filter((h) => (changes?.individual.get(h.id)?.stress ?? 0) > 0);
  if (!raised.length) return null;
  return (
    <span>
      {" "}
      · 压力变化{" "}
      {raised.length === heroes.length &&
      raised.every((h) => changes?.individual.get(h.id)?.stress === 1)
        ? "全队 +1"
        : raised
            .map((h) => heroName(name(h.id)) + " +" + changes?.individual.get(h.id)?.stress)
            .join("、")}
    </span>
  );
}
