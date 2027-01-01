import { useState, type ReactNode } from "react";
import {
  coreTrinketFreeActions,
  heroSkillSlotCount,
  heroTrinketSlotCount,
  type Command,
  type GameState,
} from "@ddbg/engine";
import { lookupTrinketHalfRule } from "../../shared/card-rule-catalog";
import { heroName } from "../../shared/hero-name";
import { ICON_EFFECT_MAP } from "../../shared/icon-catalog";
import type { CardInspectPayload } from "../../shared/card-inspect-modal";
import { HeroFigure } from "../../card-art/campaign-art";
import type { TabletopHeroState } from "../tabletop-types";
import { stanceLabelZh } from "../tabletop-stance-label";
import { atDeathsDoor, deathsDoorHint, TabletopStatusList } from "../tabletop-detail-status";
import { HeroSkills, type Profile } from "./hero-skills";
import { ResourceTrack } from "../../shared/resource-track";
import "./hero-sheet.css";

const tabs = ["属性与状态", "技能与成长", "饰品", "怪癖与疾病"] as const;
const signed = (n: number) => (n > 0 ? "+" + n : String(n));
function names(kinds: readonly string[] | undefined) {
  if (!kinds) return "资料不全";
  return (
    kinds
      .map((kind) => ICON_EFFECT_MAP[kind]?.zh ?? (kind === "shuffle" ? "位移" : kind))
      .join("、") || "无"
  );
}
function StatSources({ profile: p, game }: { profile: Profile; game: GameState }) {
  const inTown = game.dungeon?.phase === "inHamlet";
  const modifiers = p.modifiers.filter((m) => m.speed !== undefined || m.dodge !== undefined);
  return (
    <details className="sheet-sources">
      <summary>数值来源</summary>
      {p.reflexes.length > 0 && (
        <p>
          陷阱闪避 {p.trapDodge} ·{" "}
          {p.reflexes.map((v) => v.name + " " + signed(v.value)).join(" · ")}
        </p>
      )}
      <p>
        速度 {p.effectiveSpeed ?? "—"} · 属性卡 {p.speed ?? "—"}
        {p.effectiveSpeed !== undefined &&
          p.speed !== undefined &&
          p.speed !== p.effectiveSpeed &&
          " · " + (game.battle?.roomName ?? "当前区域") + " " + signed(p.effectiveSpeed - p.speed)}
      </p>
      {p.areaImmunities.length > 0 && <p>所在区域提供免疫 · {names(p.areaImmunities)}</p>}
      {modifiers.map((m) => (
        <p key={m.cardId}>
          {lookupTrinketHalfRule(m.cardId, m.face)?.name ?? "饰品"} ·{" "}
          {m.used ? "本回合已用" : "触发时可选"}
          {m.dodge !== undefined && " · 闪避 " + signed(m.dodge)}
          {m.speed !== undefined && " · 速度 " + signed(m.speed)}
          {inTown && "（出征后）"}
        </p>
      ))}
      {p.maximumSteps !== undefined && p.maximumSteps !== p.effectiveSpeed && (
        <p>可选速度修正下最多移动 {p.maximumSteps} 步</p>
      )}
    </details>
  );
}
function Growth({ profile: p }: { profile: Profile }) {
  const next = p.nextStat;
  const { hero: cost, surcharge } = p.prices;
  if (!next)
    return <p>{p.stat.level === 3 ? "英雄已达 III 级，技能可独立升级。" : "暂无下一等级资料"}</p>;
  const stats = [
    ["生命", p.stat.life, next.life],
    ["闪避", p.stat.dodge, next.dodge],
    ["技能位", p.slots, heroSkillSlotCount(next.level)],
    ["饰品位", p.trinketSlots, heroTrinketSlotCount(next.level)],
  ] as const;
  return (
    <section className="sheet-growth">
      <div className="xp-total">
        <strong>公会升级</strong>
        <span>
          {p.xp} / {cost.xp} XP · {cost.gold} 金
        </span>
      </div>
      <ResourceTrack kind="xp" value={p.xp} limit={cost.xp} />
      <p>
        {p.xp < cost.xp ? "还差 " + (cost.xp - p.xp) + " XP" : "已满足经验要求"}
        {surcharge > 0 && " · 含首领威胁 +" + surcharge + " 金"}
      </p>
      <table aria-label="属性卡升级对比">
        <thead>
          <tr>
            <th>印刷基础值</th>
            <th>当前 {["I", "II", "III"][p.stat.level - 1]}</th>
            <th>升级后 {["I", "II", "III"][next.level - 1]}</th>
          </tr>
        </thead>
        <tbody>
          {stats.map(([label, now, later]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{now}</td>
              <td data-changed={later !== now}>{later}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function HeroSheet({
  hero,
  game,
  profile: p,
  statFace,
  resolve,
  traits,
  trinkets,
  inspect,
  send,
}: {
  hero: TabletopHeroState;
  game: GameState;
  profile: Profile;
  statFace: ReactNode;
  resolve: ReactNode;
  traits: ReactNode;
  trinkets: ReactNode;
  inspect: (payload: CardInspectPayload) => void;
  send: ((cmd: Command) => void) | undefined;
}) {
  const [tab, select] = useState<(typeof tabs)[number]>("属性与状态");
  const otherDodge = p.dodge - p.stat.dodge - p.lightBonus;
  const life = hero.lifeKnown ? Math.max(0, hero.life - hero.wounds) : undefined;
  const available =
    game.trinketChoice || game.inventoryOverflowHold || game.inventoryOverflowTurn
      ? []
      : coreTrinketFreeActions(game).filter((a) => a.actorId === hero.id);
  return (
    <div className="hero-sheet" data-testid="tabletop-detail-hero">
      <div className="hero-sheet__banner">
        <HeroFigure name={hero.hero} />
        <div className="sheet-name">
          <h3>
            {heroName(hero.hero)}{" "}
            <small>
              {["I", "II", "III"][p.stat.level - 1]} · {p.xp} XP
            </small>
          </h3>
          <p>
            {hero.hero} ·{" "}
            {hero.inCauldron
              ? "锅内"
              : stanceLabelZh(hero.stance) + (game.battle ? " · 区域 " + hero.areaId : "")}
            {hero.form && (hero.form === "beast" ? " · 兽形" : " · 人形")}
          </p>
          <dl data-testid="tabletop-detail-wounds">
            <div>
              <dt>生命</dt>
              <dd>{life !== undefined ? life + "/" + hero.life : "—"}</dd>
              {life !== undefined && <ResourceTrack kind="life" value={life} limit={hero.life} />}
            </div>
            <div>
              <dt>压力</dt>
              <dd>{hero.stress}/10</dd>
              <ResourceTrack kind="stress" value={hero.stress} limit={10} />
            </div>
            <div>
              <dt>闪避</dt>
              <dd>{p.dodge}</dd>
            </div>
            <div>
              <dt>速度</dt>
              <dd>{p.effectiveSpeed ?? "—"}</dd>
            </div>
          </dl>
          {(p.lightBonus !== 0 || otherDodge !== 0) && (
            <p className="sheet-dodge">
              当前闪避 {p.dodge}
              <span>
                （基础 {p.stat.dodge}
                {p.lightBonus !== 0 && " · 光照 " + signed(p.lightBonus)}
                {otherDodge !== 0 && " · 其他 " + signed(otherDodge)}）
              </span>
            </p>
          )}
          {hero.dead ? (
            <p className="sheet-warn">已阵亡</p>
          ) : atDeathsDoor(hero) ? (
            <p className="sheet-warn">{deathsDoorHint}</p>
          ) : null}
        </div>
        {statFace}
      </div>
      <nav aria-label="英雄资料">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={(event) => {
              select(t);
              event.currentTarget.closest(".tt-detail__scroll")?.scrollTo({ top: 0 });
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "属性与状态" && (
        <div className="sheet-overview">
          <div>
            <h4>当前状态</h4>
            <TabletopStatusList
              stacks={hero.statusStacks}
              entityId={hero.id}
              testId="tabletop-detail-hero-status"
            />
            {resolve}
            <h4>抗性与免疫</h4>
            <p>抗性 · {names(p.defence?.resistances)}</p>
            <p>免疫 · {names(p.defence?.immunities)}</p>
            <StatSources profile={p} game={game} />
          </div>
          <div>
            <h4>成长与装备</h4>
            <p>
              技能 {hero.skillIds.length}/{p.slots} · 饰品 {hero.trinkets.length}/{p.trinketSlots}
            </p>
            <Growth profile={p} />
          </div>
        </div>
      )}
      {tab === "技能与成长" && (
        <HeroSkills
          key={hero.skillIds.join("/")}
          game={game}
          profile={p}
          send={send}
          inspect={inspect}
          beast={hero.form === "beast"}
        />
      )}
      {tab === "饰品" && (
        <section className="sheet-trinkets">
          {trinkets}
          {p.trinketSlots > hero.trinkets.length && (
            <ol className="sheet-empty-slots" aria-label="空闲饰品位">
              {Array.from({ length: p.trinketSlots - hero.trinkets.length }, (_, i) => (
                <li key={i}>饰品位 {hero.trinkets.length + i + 1} · 空</li>
              ))}
            </ol>
          )}
          {p.modifiers
            .filter((m) => m.used)
            .map((m) => (
              <p key={m.cardId}>
                {lookupTrinketHalfRule(m.cardId, m.face)?.name ?? "饰品"} · 本回合已用
              </p>
            ))}
          {available.map((a) => (
            <div className="sheet-accessory" key={a.cardId}>
              <button
                type="button"
                disabled={!!a.problem || !send}
                title={a.problem || (!send ? "当前仅可查看" : undefined)}
                onClick={() =>
                  send?.({ type: "useCoreTrinket", actorId: hero.id, cardId: a.cardId })
                }
              >
                使用并翻面 · {a.label}
              </button>
              {(a.problem || !send) && <span>{a.problem || "当前仅可查看"}</span>}
            </div>
          ))}
          {hero.trinkets.length > 0 && (
            <p>卡面朝向决定当前效果。需在特定时机使用的饰品会在对应决定中出现。</p>
          )}
        </section>
      )}
      {tab === "怪癖与疾病" && (
        <section className="sheet-traits">
          {!hero.quirkCount && !hero.diseaseCount && <p>当前没有怪癖或疾病。</p>}
          {traits}
        </section>
      )}
    </div>
  );
}
