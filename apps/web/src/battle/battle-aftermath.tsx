import type { BattleState, CampaignJournal } from "@ddbg/engine";
import { CampaignIcon } from "../card-art/campaign-art";
import { heroName } from "../shared/hero-name";
import { formatStatusStackLabel } from "../shared/semantic-icon-badge";
import { byStance } from "../shared/party-order";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import type { ReactNode } from "react";

const delta = (n: number) => (n > 0 ? "+" + n : String(n));

/** 按战场姿态与左栏对齐。保留战报原名，离场的英雄单列在末尾。 */
export function BattleAftermath({
  battle,
  report,
  name,
  children,
}: {
  battle: BattleState;
  report: NonNullable<CampaignJournal["last"]>;
  name: (id: string) => string;
  children?: ReactNode;
}) {
  const seats = useTabletopFormalUi()?.seats ?? [];
  const party = battle.hagCauldron
    ? [...battle.entities, battle.hagCauldron.hero]
    : battle.entities;
  const title = (id: string) => heroName(report.party.find((p) => p.id === id)?.hero ?? name(id));
  const order = byStance(battle.entities.filter((e) => e.side === "hero")).map((e) => e.id);
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  return (
    <section className="battle-aftermath" aria-label="本场收支">
      <header>
        <div>
          <p>
            {report.room} · 第 {report.round} 轮
          </p>
          <h1>{report.outcome === "victory" ? "战斗胜利" : "撤退"}</h1>
        </div>
        <dl>
          <div>
            <dt>
              <CampaignIcon name="gold" />
              金币净变化
            </dt>
            <dd>{delta(report.gold)}</dd>
          </div>
          <div>
            <dt>
              <CampaignIcon name="supplies" />
              消耗补给
            </dt>
            <dd>{report.spent}</dd>
          </div>
          <div>
            <dt>补给净变化</dt>
            <dd>{delta(report.supplies)}</dd>
          </div>
        </dl>
      </header>
      <table>
        <thead>
          <tr>
            <th>英雄</th>
            <th>当前生命</th>
            <th>伤口变化</th>
            <th>压力变化</th>
            <th>战后状况</th>
          </tr>
        </thead>
        <tbody>
          {[...report.party]
            .sort((a, b) => rank(a.id) - rank(b.id))
            .map((p) => {
              const h = party.find((h) => h.id === p.id);
              const seat = seats.indexOf(p.id);
              const danger = h?.life != null && h.wounds >= h.life;
              const effects = h?.statusStacks?.filter(
                (s) => s.kind === "bleed" || s.kind === "blight",
              );
              const gains = p.gained.map(
                (id) =>
                  "获得 " + (battle.conditions?.quirks.find((q) => q.id === id)?.name ?? "怪癖"),
              );
              const lost = p.lost.map(
                (id) =>
                  "移除 " + (battle.conditions?.quirks.find((q) => q.id === id)?.name ?? "怪癖"),
              );
              const notes = [
                danger && "死门",
                ...(effects?.map((s) => formatStatusStackLabel(s)) ?? []),
                p.disease === undefined ? "" : p.disease ? "患上疾病" : "疾病移除",
                ...gains,
                ...lost,
              ].filter(Boolean);
              return (
                <tr key={p.id}>
                  <th scope="row">
                    {seat >= 0 && <small>席 {seat + 1} </small>}
                    {title(p.id)}
                  </th>
                  <td data-risk={danger}>
                    {p.dead
                      ? "阵亡"
                      : h?.life !== undefined
                        ? Math.max(0, h.life - h.wounds) + "/" + h.life
                        : "—"}
                  </td>
                  <td data-direction={Math.sign(p.wounds)}>{delta(p.wounds)}</td>
                  <td data-direction={Math.sign(p.stress)}>{delta(p.stress)}</td>
                  <td data-risk={p.dead || danger}>{p.dead ? "阵亡" : notes.join(" · ") || "—"}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
      {report.rescues.length > 0 && (
        <p className="review-rescues">
          脱离死门 ·{" "}
          {report.rescues
            .map(
              (r) =>
                "第 " +
                r.round +
                " 轮 " +
                title(r.by) +
                (r.by === r.saved ? "自救" : "救助" + title(r.saved)),
            )
            .join("，")}
        </p>
      )}
      {party.some(
        (h) => h.side === "hero" && !h.dead && h.life !== undefined && h.wounds >= h.life,
      ) && (
        <p className="estate-risk">仍有英雄在死门，恢复至少 1 点生命可脱离。注意下一次补给机会。</p>
      )}
      {children}
    </section>
  );
}
