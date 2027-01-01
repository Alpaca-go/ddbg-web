import { impendingDoomSkillLabelFromDie, type readPounderRuntimeContext } from "@ddbg/engine";
import { AidIcon } from "../card-art/player-aid-icon";
import { battleAreaDistance, hasBossAbilities } from "@ddbg/engine";
import { ChangeNote, type UnitChanges } from "./unit-changes";
import { useState } from "react";
import { art } from "../card-art/private-art";
import type { BattleState, heroSkillForecast } from "@ddbg/engine";
import { heroName } from "../shared/hero-name";
import { ICON_EFFECT_MAP } from "../shared/icon-catalog";
import { formatStatusStack } from "../tabletop/tabletop-detail-status";
import {
  cachedPrintMonsterUrl,
  lookupPrintMonsterFace,
} from "../card-art/resolve-print-monster-art";
import {
  lookupHeroStandeeArt,
  cachedPrintHeroStandeeUrl,
} from "../card-art/resolve-print-hero-standee-art";

type Entity = BattleState["entities"][number];
type Forecast = ReturnType<typeof heroSkillForecast>;
export function monsterNumbers(entities: BattleState["entities"]) {
  // 阵亡不会改变存活敌人的编号。
  return new Map(entities.filter((e) => e.side === "monster").map((e, i) => [e.id, i + 1]));
}
// 怪物按原编号，我方按姿态。只排列显示用的副本，不重排施放指令里的目标。
export function rosterUnits(entities: BattleState["entities"]) {
  const stances = ["aggressive", "defensive", "ranged", "support"];
  return entities
    .filter((e) => !e.dead)
    .sort((a, b) => {
      if (a.side !== b.side) return a.side === "monster" ? -1 : 1;
      return a.side === "monster"
        ? 0
        : stances.indexOf(a.stance ?? "") - stances.indexOf(b.stance ?? "");
    });
}
export function vitality(e: Entity, b: BattleState) {
  const pool = e.oneBodyPoolId ? b.oneBodyPools?.[e.oneBodyPoolId] : undefined;
  const life = pool?.life ?? e.life;
  const current = life === undefined ? undefined : Math.max(0, life - (pool?.wounds ?? e.wounds));
  return {
    text: current === undefined ? "—" : current + "/" + life,
    percent: life && current !== undefined ? (current / life) * 100 : undefined,
  };
}
export function TokenFace({ e, fallback }: { e: Entity; fallback: string }) {
  const [missing, setMissing] = useState<string>();
  const card = e.monsterCardId && lookupPrintMonsterFace(e.monsterCardId);
  const standee = e.hero && lookupHeroStandeeArt(e.hero);
  const portrait =
    art.campaign && e.hero && e.hero !== "SHIELDBREAKER"
      ? "/campaign-art/portrait" + e.hero.toLowerCase().replace(/[^a-z]/g, "") + ".png?thumb=icon"
      : undefined;
  const print = card
    ? cachedPrintMonsterUrl(card)
    : standee
      ? cachedPrintHeroStandeeUrl(standee)
      : undefined;
  const src = portrait && !missing ? portrait : print;
  return (
    <span
      className={"piece-face " + (src === portrait ? "roster" : card ? "foe" : "standee")}
      aria-hidden="true"
    >
      {src && src !== missing ? (
        <img src={src} alt="" draggable={false} onError={() => setMissing(src)} />
      ) : (
        fallback
      )}
    </span>
  );
}
export function unitConditions(e: Entity) {
  return [
    ...new Set(
      [
        e.guard && "守护",
        e.innateProtection && "防护",
        e.untargetable && "不可作为攻击目标",
        ...(e.statusStacks ?? []).map(formatStatusStack),
      ].filter(Boolean),
    ),
  ].join(" · ");
}
/** 只读已算出的结果。共用生命或尚未完成的选择没有余额时不推测。 */
export function AimResult({ row, hover = false }: { row: Forecast[number]; hover?: boolean }) {
  const hp = row.remaining;
  const normal = hp.fixed.length ? "fixed" : hp.hit.length ? "hit" : "critical";
  const effect =
    normal === "critical"
      ? "暴击"
      : row.effect === "damage"
        ? "伤害"
        : row.effect === "heal"
          ? "治疗"
          : row.effect === "stress"
            ? "压力"
            : "效果";
  const projected = hp[normal].length
    ? effect + " " + row[normal].join("/") + " → 余 " + hp[normal].join("/")
    : "";
  return (
    <span
      className={hover ? "hover-forecast" : "unit-estimate"}
      title="按当前状态估算，不含可选饰品与连锁效果"
    >
      {row.rolled ? "命中 " + row.hits * 10 + "%" : "无需命中骰"}
      {hover && row.rolled && "（含暴击 " + row.criticals * 10 + "%）"}
      {projected && " · " + projected}
      {hover && row.effect === "damage" && (
        <>
          {!hp.hit.length && row.hit.length > 0 && " · 伤害 " + row.hit.join("/")}
          {(!projected || normal !== "critical") &&
            row.critical.length > 0 &&
            " · 暴击 " + row.critical.join("/")}
        </>
      )}
      {row.riposte > 0 && <b> · 反击最高 {row.riposte}</b>}
    </span>
  );
}
export function TargetForecast({
  forecast,
  battle,
  name,
  compact = false,
}: {
  forecast: Forecast;
  battle: BattleState;
  name: (e: Entity) => string;
  compact?: boolean;
}) {
  if (!forecast.length) return null;
  const compare = compact && forecast.length > 1;
  const numbers = monsterNumbers(battle.entities);
  return (
    <section
      className="target-forecast"
      aria-label="目标试算"
      aria-description="未计可选饰品与后续结算"
      aria-live="polite"
      data-compare={compare}
    >
      {!compact && (
        <h3>
          目标试算 <small>未计可选饰品与后续结算</small>
        </h3>
      )}
      {forecast.map((f) => {
        const e = battle.entities.find((e) => e.id === f.targetId);
        if (!e) return null;
        const turn = battle.encounter?.turn;
        const actor = turn?.type === "hero" && battle.entities.find((a) => a.id === turn.actorId);
        const distance = actor ? battleAreaDistance(battle.areas, actor.areaId, e.areaId) : null;
        const label =
          f.effect === "heal"
            ? "治疗"
            : f.effect === "stress"
              ? "压力"
              : f.effect === "damage"
                ? "伤害"
                : "";
        const impact = (kind: "hit" | "critical" | "fixed") => {
          const life = f.remaining[kind];
          return (
            f[kind].length > 0 &&
            (kind === "critical"
              ? "暴击 " + f.criticals * 10 + "% "
              : kind === "hit"
                ? "普通命中 " + (f.hits - f.criticals) * 10 + "% "
                : "") +
              label +
              " " +
              f[kind].join("/") +
              (life.length ? " → 余 " + life.join("/") : "")
          );
        };
        const values = [
          impact("fixed"),
          impact("hit"),
          impact("critical"),
          f.riposte > 0 && "反击最高 " + f.riposte,
        ].filter(Boolean);
        if (compact) {
          const effect = [
            f.fixed.length && label + " " + f.fixed.join("/"),
            f.hit.length && label + " " + f.hit.join("/"),
            f.critical.length && "暴击" + label + " " + f.critical.join("/"),
            f.possibleStatuses.length &&
              "可能附加" +
                f.possibleStatuses.map((kind) => ICON_EFFECT_MAP[kind]?.zh ?? kind).join("、"),
            f.riposte > 0 && "反击最高 " + f.riposte,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <div key={e.id} className="forecast-row" title={name(e)}>
              <b>
                {e.side === "monster" ? (
                  <>
                    <span className="forecast-id">{numbers.get(e.id)} 号</span>
                    <span className="forecast-name">{name(e).replace(/^(棋子 )?\d+ · /, "")}</span>
                  </>
                ) : (
                  name(e)
                )}
              </b>
              <small>
                {distance !== null && <span className="forecast-distance">距离 {distance} · </span>}
                {f.rolled
                  ? "命中 " + f.hits * 10 + "%（含暴击 " + f.criticals * 10 + "%）"
                  : "无需命中骰"}
              </small>
              {effect && <span>{effect}</span>}
            </div>
          );
        }
        return (
          <div key={e.id}>
            <b>{name(e)}</b> · 生命 {vitality(e, battle).text}
            {distance !== null && " · 距离 " + distance}
            {f.rolled && (
              <>
                {" "}
                <span className="chance-summary">
                  命中 {f.hits * 10}%（含暴击 {f.criticals * 10}%）
                  <span
                    aria-hidden="true"
                    className="chance-track"
                    title="金色为暴击，青色为普通命中，暗格为未命中"
                  >
                    {Array.from({ length: 10 }, (_, index) => (
                      <i
                        key={index}
                        data-result={
                          index < f.criticals ? "critical" : index < f.hits ? "hit" : "miss"
                        }
                      />
                    ))}
                  </span>
                </span>
              </>
            )}
            {values.length > 0 && (
              <span className="forecast-effect">
                {" "}
                {f.effect === "damage" ? (
                  <AidIcon kind="damage" />
                ) : f.effect === "stress" ? (
                  <AidIcon kind="stress" />
                ) : null}{" "}
                {values.join(" · ")}
              </span>
            )}
            {actor && f.rolled && (
              <p className="roll-detail">
                {[
                  f.printed?.accuracy != null && "卡面精准 " + f.printed.accuracy,
                  "目标闪避 " + (e.dodge ?? 0),
                  f.printed?.crit != null && "卡面暴击值 " + f.printed.crit,
                  actor.buffStacks && "自身增益 +" + actor.buffStacks,
                  e.side !== actor.side && e.debuffStacks && "目标减益 · 暴击值 +" + e.debuffStacks,
                  e.side !== actor.side && e.markStacks && "标记 · 精准 +" + e.markStacks,
                  battle.light <= 4 && "光照 · 暴击值 +1",
                  battle.light === 0 && e.side === "monster" && "黑暗 · 闪避 +1",
                  battle.light === 5 && e.side === "hero" && "光照 · 闪避 +1",
                ]
                  .filter(Boolean)
                  .join(" · ")}
                <br />
                按实际骰面计算（先判暴击） ·{" "}
                {(["crit", "hit", "miss"] as const)
                  .map((k) => {
                    const numbers = f.faces.flatMap((v, i) => (v === k ? [i + 1] : []));
                    return numbers.length
                      ? { crit: "暴击", hit: "普通命中", miss: "落空" }[k] +
                          " " +
                          numbers.join("、")
                      : "";
                  })
                  .filter(Boolean)
                  .join(" ｜ ")}
              </p>
            )}
            {f.possibleStatuses.length > 0 && (
              <small className="possible-effects">
                {" "}
                卡面可能附加{" "}
                {f.possibleStatuses.map((kind) => ICON_EFFECT_MAP[kind]?.zh ?? kind).join("、")} ·
                以抗性及免疫结算为准
              </small>
            )}
            {unitConditions(e) && <small> 当前 {unitConditions(e)}</small>}
          </div>
        );
      })}
    </section>
  );
}
const encounters: Record<string, string> = {
  "room_tile:ruins:10": "死灵法师 · 留意召唤的骷髅",
  "room_tile:ruins:11": "先知 · 留意木长椅与落石",
  "room_tile:ruins:12": "收藏家 · 检查召唤物与宝箱",
  "room_tile:ruins:13": "狂信徒 · 关注火刑架",
  "room_tile:darkest:09": "圣堂骑士 · 尖刺坑在移动落点或强制位移时触发",
  "room_tile:darkest:10": "错乱恐魔 · 位移后复查姿态与技能",
  "room_tile:darkest:11": "巨囊 · 留意增援与位移",
  "room_tile:darkest:12": "先祖 · 最终战",
  "room_tile:weald:10": "女巫 · 关注锅内英雄与释放决定",
  "room_tile:weald:11": "尖啸魔 · 鸟巢限制进入",
  "room_tile:weald:12": "火炮 · 点火手与火炮同区时可触发炮击",
  "room_tile:cove:10": "塞壬 · 留意控制与英雄站位",
  "room_tile:cove:11": "跛行者 · 留意触手和祭坛",
  "room_tile:cove:12": "溺亡船员 · 留意锚手与溺水区",
  "room_tile:warrens:10": "猪王 · 途经毒水会触发腐蚀",
  "room_tile:warrens:11": "血肉 · 多个部位共享生命",
  "room_tile:warrens:12": "沃尔夫 · 关注路障与炸药桶",
};
export function bossVitals(battle: BattleState) {
  const pools = new Set<string>();
  return battle.entities
    .filter((e) => {
      if (e.side !== "monster" || !hasBossAbilities(e.monsterCardId)) return false;
      if (!e.oneBodyPoolId) return true;
      if (pools.has(e.oneBodyPoolId)) return false;
      pools.add(e.oneBodyPoolId);
      return true;
    })
    .map((e) => ({ entity: e, ...vitality(e, battle) }));
}

export function BossWatch({
  pounder,
  changes,
  room,
  battle: b,
  phase,
  name,
}: {
  name: (e: Entity) => string;
  changes: UnitChanges | undefined;
  room: string | undefined;
  battle: BattleState;
  phase: { current: number; total: number } | undefined;
  pounder?: ReturnType<typeof readPounderRuntimeContext> | undefined;
}) {
  if (b.encounter?.turn.type === "finished" || b.encounter?.turn.type === "halted") return null;
  const title = pounder ? "火炮" : room && encounters[room];
  const matchman =
    pounder && b.entities.find((e) => !e.dead && e.monsterCardId === pounder.matchmanCardId);
  const gun =
    pounder && b.entities.find((e) => !e.dead && e.monsterCardId === pounder.pounderCardId);
  if (!title) return null;
  const details = [
    phase && "本局第 " + phase.current + " / " + phase.total + " 战",
    b.hagCauldron && "锅中 · " + heroName(b.hagCauldron.hero.hero ?? "英雄"),
    b.pounderFire
      ? "已点火 · 正在炮击"
      : gun &&
        (matchman
          ? "点火手在 " +
            matchman.areaId +
            " 区 · " +
            (matchman.areaId === gun.areaId
              ? "已与火炮同区"
              : "需到火炮所在 " + gun.areaId + " 区") +
            "，在其行动点火前击杀可阻止炮击"
          : "点火手已倒下 · 当前无法点火，留意增援"),
    b.vvulfBarrelAreaId && "炸药桶 · " + b.vvulfBarrelAreaId,
    room === "room_tile:ruins:13" &&
      (() => {
        const pyre = b.entities.find(
          (e) => !e.dead && e.side === "monster" && /pyre|火刑架/i.test(name(e)),
        );
        return pyre
          ? "火刑架 · " +
              pyre.areaId +
              " 区 · 同区英雄 " +
              (b.entities
                .filter((e) => e.side === "hero" && !e.dead && e.areaId === pyre.areaId)
                .map((e) => name(e))
                .join("、") || "无")
          : "当前无火刑架";
      })(),
    b.woodenPews?.length &&
      "木长椅 · " +
        [...new Set(b.woodenPews.map((p) => p.areaId))]
          .map((a) => a + " ×" + b.woodenPews!.filter((p) => p.areaId === a).length)
          .join(" / "),
    b.impendingDoomDie !== undefined &&
      "待用末日骰 " +
        b.impendingDoomDie +
        " → " +
        impendingDoomSkillLabelFromDie(b.impendingDoomDie) +
        " · 每次行动后重掷",
    ...[
      b.prophetActionsThisRound,
      b.hagActionsThisRound,
      b.fanaticActionsThisRound,
      b.sirenActionsThisRound,
      b.drownedCrewActionsThisRound,
    ]
      .filter((n) => n !== undefined)
      .map((n) => "本轮已行动 " + n + " 次"),
  ].filter(Boolean);
  return (
    <aside className="boss-watch" aria-label="首领动态">
      <b>{title}</b> {details.length > 0 && <span>{details.join(" · ")}</span>}
      <div className="boss-vitals">
        {bossVitals(b).map(({ entity: e, text, percent }) => (
          <div key={e.id}>
            <strong>{e.oneBodyPoolId ? "共享生命" : name(e)}</strong>
            {e.oneBodyPoolId && <ChangeNote change={changes?.pools.get(e.oneBodyPoolId)} />}
            <div className="boss-meter" aria-hidden="true">
              {percent !== undefined && (
                <i style={{ width: percent + "%", minWidth: percent > 0 ? 4 : 0 }} />
              )}
            </div>
            <strong className={percent && percent < 5 ? "last-health" : undefined}>{text}</strong>
          </div>
        ))}
      </div>
    </aside>
  );
}
