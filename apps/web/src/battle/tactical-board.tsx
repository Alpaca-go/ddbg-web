import { IncomingAttack, PartyImpact } from "./incoming-attack";
import type { monsterForecast } from "@ddbg/engine";
import { AidIcon } from "../card-art/player-aid-icon";
import { StatusTray } from "../shared/status-tray";
import { ChangeNote, type UnitChanges } from "./unit-changes";
import {
  BossWatch,
  monsterNumbers,
  TokenFace,
  unitConditions,
  vitality,
  AimResult,
} from "./battle-insight";
import { terrainNotes, type Terrain } from "./terrain";
import type { heroSkillForecast, readPreparedMonsterPlan } from "@ddbg/engine";
import { useState, type ReactNode } from "react";
import { isAbsoluteNothingnessEntity, type BattleState } from "@ddbg/engine";
import { BattleRoomTileBoard } from "../card-art/battle/battle-room-tile-board";

import { heroName } from "../shared/hero-name";
import { stanceLabelZh } from "../tabletop/tabletop-stance-label";
import { tacticalMap } from "./tactical-map";
import { useBoardKeys } from "./board-keys";
import { observeZones } from "./zone-layout";

type Area = BattleState["areas"][number];
type Entity = BattleState["entities"][number];
export type Pick = {
  emptyCast?: boolean;
  reason?: string | undefined;
  distance?: number | null;
  preview?: () => ReturnType<typeof heroSkillForecast>;
  selected?: boolean;
  through?: boolean;
  mustLeave?: boolean;
  choose?: (() => void) | undefined;
};
export type BoardInput = {
  hint: string;
  notice?: ReactNode;
  context?: ReactNode;
  prepareSupplies?: (id: string) => void;
  changes?: UnitChanges | undefined;
  moving?: boolean;
  result?: string;
  enemyTarget?: string;
  threats?: ReturnType<typeof monsterForecast>;
  plan?: ReturnType<typeof readPreparedMonsterPlan>;
  summon?: string | undefined;
  pounder?: ReturnType<typeof import("@ddbg/engine").readPounderRuntimeContext>;
  confirmAfterZoom?: boolean;
  terrain?: (area: Area) => Terrain;
  phase?: { current: number; total: number } | undefined;
  forecast?: ReturnType<typeof heroSkillForecast>;
  path: readonly string[];
  area: (id: string) => Pick;
  entity: (id: string) => Pick;
};
const stances = ["aggressive", "defensive", "ranged", "support"];
const tone = (pick: Pick) =>
  pick.selected ? "chosen" : pick.choose ? "ready" : pick.reason ? "blocked" : "idle";

export function TacticalBoard({
  battle,
  roomTileId,
  label,
  actorId,
  input,
  entityName,
  inspect,
  renderEffects,
}: {
  battle: BattleState;
  roomTileId: string | undefined;
  label: string;
  actorId: string | undefined;
  input: BoardInput;
  entityName: (id: string) => string;
  inspect: ((side: Entity["side"], id: string) => void) | undefined;
  renderEffects: (area: Area) => ReactNode;
}) {
  const [folded, fold] = useState(false);
  const [showRanks, setShowRanks] = useState(false);
  const [foes, showFoes] = useState(false);
  const [allies, showAllies] = useState(false);
  const [focus, setFocus] = useState<{ area: string; entity?: string }>();

  const actor = battle.entities.find((e) => e.id === actorId);
  const living = battle.entities.filter((e) => !e.dead);
  const areaPieces = new Set(living.filter(isAbsoluteNothingnessEntity));
  const group = (side: Entity["side"]) =>
    living
      .filter((e) => e.side === side)
      .sort((a, b) => stances.indexOf(a.stance ?? "") - stances.indexOf(b.stance ?? ""));
  const numbers = monsterNumbers(battle.entities);
  const firstPick = living.find((e) => input.entity(e.id).choose)?.id;
  const boardKeys = useBoardKeys(
    [...battle.areas.map((a) => "area:" + a.id), ...living.map((e) => e.id)],
    firstPick ??
      "area:" +
        (battle.areas.find((a) => input.area(a.id).choose)?.id ??
          actor?.areaId ??
          battle.areas[0]?.id),
  );
  const relevant = (e: Entity) =>
    !input.moving && (input.entity(e.id).choose || input.entity(e.id).selected);
  const needsAllies = !group("monster").length || group("hero").some(relevant);
  // 混合目标保留双方。移动、宝箱、换姿态与怪物预告优先展示当前决定。
  const supporting = needsAllies && !group("monster").some(relevant);
  const contextual = !!(input.context || input.plan);
  const collapse = contextual ? !showRanks : folded;
  const visibleSides: Entity["side"][] = supporting
    ? foes
      ? ["hero", "monster"]
      : ["hero"]
    : needsAllies || allies
      ? ["monster", "hero"]
      : ["monster"];
  const ranks = visibleSides.flatMap(group);
  const listKeys = useBoardKeys(
    ranks.flatMap((e) => [e.id, "inspect:" + e.id]),
    ranks.find((e) => input.entity(e.id).choose)?.id ?? ranks[0]?.id,
  );
  const name = (e: Entity) => heroName(entityName(e.id));
  const badge = (e: Entity) =>
    e.side === "hero" ? name(e).slice(0, 1) : String(numbers.get(e.id));
  const threatened = (id: string) =>
    input.threats?.length ? input.threats.some((t) => t.id === id) : input.enemyTarget === id;
  const selectedArea =
    living.find((e) => e.id === input.enemyTarget || input.entity(e.id).selected)?.areaId ??
    battle.areas.find((a) => input.area(a.id).selected)?.id;
  const active =
    battle.areas.find(
      (a) => a.id === (focus?.area || selectedArea || input.path.at(-1) || actor?.areaId),
    ) ?? battle.areas[0]!;
  const atDestination = input.moving && active.id === input.path.at(-1);
  const hovered = living.find((e) => e.id === focus?.entity);
  const pick = hovered
    ? input.entity(hovered.id)
    : focus || input.path.length > 1
      ? input.area(active.id)
      : {};
  const terrain = input.terrain?.(active) ?? {};
  const preview = hovered && pick.preview?.().find((row) => row.targetId === hovered.id);
  const map = tacticalMap(battle.areas, roomTileId, input.path);
  const plan = input.plan;
  const plannedRoute =
    plan?.routes.length === 1
      ? plan.routes[0]
      : plan?.routes.find((path) => path.at(-1) === focus?.area);
  const withFocus = (area: string, entity?: string) => {
    const enter = () => setFocus(entity ? { area, entity } : { area });
    return {
      onMouseEnter: enter,
      onMouseLeave: () => setFocus(undefined),
      onFocus: enter,
      onBlur: () => setFocus(undefined),
    };
  };
  const chooseEntity = (e: Entity) => {
    const choice = input.entity(e.id);
    if (choice.choose) choice.choose();
    else if (!choice.reason) inspect?.(e.side, e.id);
  };
  const board = (
    <div
      key={map.room ?? battle.areas.map((a) => a.id).join("/")}
      ref={observeZones}
      className="tactical-overlay"
      role="group"
      aria-label="棋盘区域与棋子"
      {...boardKeys.group}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100">
        {map.edges.map((edge) => (
          <polyline
            key={edge.key}
            data-edge={edge.key}
            data-from={edge.from}
            data-to={edge.to}
            data-selected={edge.selected}
            data-teleport={edge.teleport}
            data-near={active.id === edge.from || active.id === edge.to}
            points={edge.line}
          />
        ))}
      </svg>
      {battle.areas.map((a) => {
        const [x, y] = map.points.get(a.id)!;
        const occupants = living.filter((e) => e.areaId === a.id);
        const option = input.area(a.id);
        const notes = terrainNotes(input.terrain?.(a) ?? {});
        const loot = battle.loot?.placed.some((t) => t.areaId === a.id);
        const pewCount = battle.woodenPews?.filter((p) => p.areaId === a.id).length ?? 0;
        const token =
          battle.vvulfBarrelAreaId === a.id ? "炸药桶" : pewCount ? "木长椅" : loot ? "宝箱" : "";
        const count = pewCount > 1 ? String(pewCount) : "";
        return (
          <div
            key={a.id}
            data-strip={map.strips?.includes(a.id)}
            data-small={a.capacity === 1}
            data-danger={notes.length > 0}
            data-transit={a.zeroCapacity || option.through || option.mustLeave}
            data-portal={a.teleporter}
            data-crowded={occupants.length > 4 && !map.strips?.includes(a.id)}
            data-area={a.id}
            className="tactical-zone"
            style={{ left: x + "%", top: y + "%" }}
            data-lit={active.id === a.id}
            data-actor={actor?.areaId === a.id}
            data-adjacent={active.adjacent.includes(a.id)}
            data-empty-cast={option.emptyCast}
            data-pick={tone(option)}
          >
            <button
              type="button"
              data-testid={"area-" + a.id}
              {...boardKeys.item("area:" + a.id)}
              aria-pressed={option.selected}
              title={[a.id, ...notes, option.reason].filter(Boolean).join(" · ")}
              aria-label={`区域 ${a.id}，相邻 ${a.adjacent.join("、") || "无"}${token && "，" + token + count}${a.teleporter ? "，传送区" : ""}${notes.length ? "，" + notes.join("，") : ""}`}
              aria-description={option.reason ?? (option.choose ? input.hint : undefined)}
              {...withFocus(a.id)}
              onClick={() => {
                option.choose?.();
              }}
            >
              {a.id}
              {notes.length > 0 && (
                <i aria-hidden="true" className="zone-danger">
                  !
                </i>
              )}
              {token && (
                <span className="zone-token" title={token}>
                  {token === "炸药桶" ? "桶" : token === "木长椅" ? "椅" + count : "◆"}
                </span>
              )}
              {option.choose && (
                <span aria-hidden="true" className="zone-plus">
                  {option.emptyCast ? "空" : option.through || option.mustLeave ? "↝" : "＋"}
                </span>
              )}
            </button>
            {occupants.length > 0 && (
              <div className="tactical-pieces">
                {occupants.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    {...withFocus(a.id, e.id)}
                    className={e.side}
                    data-area-piece={areaPieces.has(e) || undefined}
                    data-testid={"area-occupant-" + e.id}
                    {...boardKeys.item(e.id)}
                    data-actor={e.id === actorId}
                    data-threatened={threatened(e.id)}
                    data-pick={tone(input.entity(e.id))}
                    aria-label={`${name(e)} · 区域 ${a.id}`}
                    aria-pressed={input.entity(e.id).selected}
                    aria-description={
                      input.entity(e.id).reason ??
                      (input.entity(e.id).choose ? input.hint : undefined)
                    }
                    title={[
                      name(e),
                      areaPieces.has(e)
                        ? "占 1 格 · 不能选为技能目标"
                        : "生命 " + vitality(e, battle).text,
                      unitConditions(e),
                      input.entity(e.id).reason,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    onClick={() => chooseEntity(e)}
                  >
                    <TokenFace e={e} fallback={badge(e)} />
                    {e.side === "monster" && !areaPieces.has(e) && (
                      <span className="piece-number">{badge(e)}</span>
                    )}
                    {e.life !== undefined && !areaPieces.has(e) && (
                      <span className="piece-life" aria-hidden="true">
                        <i style={{ width: vitality(e, battle).percent + "%" }} />
                      </span>
                    )}
                    {unitConditions(e) && <span className="piece-status" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
  return (
    <section
      className="tactical-board"
      data-supporting={supporting}
      data-contextual={contextual}
      aria-label="区域板"
    >
      <button
        className="battle-skip"
        type="button"
        onClick={(event) =>
          event.currentTarget
            .closest(".tt-root")
            ?.querySelector<HTMLElement>("#battle-action-panel")
            ?.focus()
        }
      >
        跳到当前行动
      </button>
      <BattleRoomTileBoard
        inspectable
        {...(map.room ? { roomTileId: map.room } : {})}
        tileLabel={label}
        overlay={board}
        header={
          <>
            <h2>{label}</h2>
            <span>
              {input.hint}
              {battle.areas.some((a) => a.teleporter) && (
                <small className="portal-hint"> · 虚线为传送</small>
              )}
            </span>
          </>
        }
        zoomDetails={
          <div className="zoom-readout" aria-live="polite">
            <b>
              {hovered ? name(hovered) + " · " : ""}
              {active.id}
            </b>
            {input.path.join(" → ")}
            {pick.distance != null && " · 距离 " + pick.distance + " · "}
            {pick.through
              ? "仅可经过，继续选下一步"
              : pick.mustLeave
                ? "下一行动必须离开"
                : (pick.reason ?? input.hint)}
            {input.confirmAfterZoom && " · 关闭后确认"}
            <div>{[...terrainNotes(terrain), terrain.benefit].filter(Boolean).join(" · ")}</div>
          </div>
        }
      >
        <BossWatch
          pounder={input.pounder}
          room={map.room}
          battle={battle}
          phase={input.phase}
          name={name}
          changes={input.changes}
        />
        {input.notice}
        {input.result && !input.forecast?.length && !input.context && (
          <p className="battle-outcome" aria-label="上一步结算" aria-live="polite">
            {input.result}
            <PartyImpact changes={input.changes} battle={battle} name={entityName} />
          </p>
        )}
        {input.context}
        {plan && (
          <section className="enemy-plan" aria-label="怪物意图">
            <strong>
              {entityName(plan.actorId)} · {plan.skill || "技能 " + plan.slot} →{" "}
              {!plan.positioned && "追踪目标（可能不攻击）"}
              {heroName(entityName(plan.targetId))}
              {input.threats
                ?.filter((t) => !t.primary)
                .map((t) => "、" + heroName(entityName(t.id)))}
            </strong>
            <small>
              卡面射程 {plan.range} · 当前距离 {plan.distance ?? "不可达"} ·{" "}
              {plan.positioned
                ? "已定位"
                : plannedRoute
                  ? plannedRoute.length === 1
                    ? "原地"
                    : "路线示例 " + plannedRoute.join(" → ")
                  : "候选落点 " + plan.routes.map((path) => path.at(-1)).join("、")}
            </small>
            {input.summon && <small>{input.summon}</small>}
            <IncomingAttack
              battle={battle}
              rows={input.threats ?? []}
              name={entityName}
              prepareSupplies={input.prepareSupplies}
            />
          </section>
        )}
        <div className="rank-controls">
          <strong>
            {collapse
              ? "站位"
              : supporting
                ? "我方 · " + group("hero").length
                : "敌方 · " + group("monster").length}
          </strong>
          {!collapse && supporting && group("monster").length > 0 && (
            <button type="button" aria-pressed={foes} onClick={() => showFoes(!foes)}>
              {foes ? "收起敌方" : "显示敌方"}
            </button>
          )}
          {!collapse && !needsAllies && (
            <button type="button" aria-pressed={allies} onClick={() => showAllies(!allies)}>
              {allies ? "收起我方" : "显示我方"}
            </button>
          )}
          <button
            type="button"
            className="collapse-ranks"
            aria-expanded={!collapse}
            onClick={() => (contextual ? setShowRanks(!showRanks) : fold(!folded))}
          >
            {collapse ? "展开" : "收起"}站位名单
          </button>
        </div>
        <div
          style={collapse ? { display: "none" } : undefined}
          className="tactical-sides"
          role="group"
          aria-label="角色与详情"
          onBlurCapture={listKeys.onBlurCapture}
          {...listKeys.group}
        >
          {visibleSides.map((side) => (
            <section
              key={side}
              className={"rank-" + side}
              aria-label={side === "hero" ? "英雄站位" : "怪物站位"}
            >
              <h3>{side === "hero" ? "英雄站位" : "怪物站位"}</h3>
              <div className="unit-grid">
                {group(side).map((e) => {
                  const target = input.entity(e.id);
                  const areaPiece = areaPieces.has(e);
                  const life = vitality(e, battle);
                  const estimate =
                    input.forecast?.find((f) => f.targetId === e.id) ??
                    (hovered === e ? preview : undefined);
                  const note =
                    e.id === input.enemyTarget
                      ? "主目标"
                      : threatened(e.id)
                        ? "同受攻击"
                        : target.selected
                          ? "✓ 已选中"
                          : target.choose
                            ? input.moving
                              ? target.through
                                ? "经过"
                                : "前往"
                              : "可选"
                            : "";
                  return (
                    <div
                      className={"tactical-unit " + side}
                      data-area-piece={areaPiece || undefined}
                      key={e.id}
                      data-testid={"entity-" + e.id}
                      data-lit={active.id === e.areaId}
                      data-actor={e.id === actorId}
                      data-threatened={threatened(e.id)}
                      data-pick={tone(target)}
                      {...withFocus(e.areaId, e.id)}
                    >
                      <button
                        className="unit-pick"
                        {...listKeys.item(e.id)}
                        type="button"
                        aria-pressed={target.selected}
                        aria-disabled={!target.choose && Boolean(target.reason)}
                        aria-description={
                          target.reason ?? (target.choose ? input.hint : "查看详情")
                        }
                        title={target.reason ?? name(e)}
                        onClick={() => chooseEntity(e)}
                      >
                        <TokenFace e={e} fallback={badge(e)} />
                        <span className="unit-summary">
                          <strong>{name(e)}</strong>
                          {note && <span className="unit-target">{note}</span>}
                          {!estimate && <ChangeNote change={input.changes?.individual.get(e.id)} />}
                          <small>
                            {areaPiece ? "区域棋子" : e.stance ? stanceLabelZh(e.stance) : "—"} ·{" "}
                            <span className="unit-area">区域 {e.areaId}</span>
                            {target.distance != null && side === "monster" && (
                              <span className="target-distance"> · 距离 {target.distance}</span>
                            )}
                            {areaPiece ? (
                              <span> · 占 1 格 · 不可作为攻击目标</span>
                            ) : e.oneBodyPoolId ? (
                              <span className="unit-life"> · 共用生命</span>
                            ) : (
                              <span className="unit-life"> · 生命 {life.text}</span>
                            )}
                          </small>
                          {side === "monster" &&
                            !areaPiece &&
                            !e.oneBodyPoolId &&
                            life.percent !== undefined && (
                              <span className="unit-health" aria-hidden="true">
                                <span style={{ width: life.percent + "%" }} />
                              </span>
                            )}
                          {estimate && <AimResult row={estimate} />}
                          {supporting && side === "hero" && !!e.statusStacks?.length && (
                            <small className="hero-status-note">{unitConditions(e)}</small>
                          )}
                          {e.side === "monster" && !areaPiece && unitConditions(e) && (
                            <small className="foe-status" title={unitConditions(e)}>
                              <StatusTray stacks={e.statusStacks ?? []} id={e.id} />
                              {e.innateProtection && <AidIcon kind="protection" />}
                              {[
                                e.guard && "守护",
                                e.innateProtection && "防护",
                                e.untargetable && "不可作为攻击目标",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={"查看 " + entityName(e.id) + " 详情"}
                        {...listKeys.item("inspect:" + e.id)}
                        onClick={() => inspect?.(e.side, e.id)}
                      >
                        ›
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <section className="zone-readout" aria-live="polite">
          <strong className="zone-name">
            {hovered ? name(hovered) + " · " : ""}
            {active.id}
            {pick.distance != null && " · 距离 " + pick.distance}
            {active.teleporter && " · 传送区"}
            {active.zeroCapacity && " · 容量为零"}
          </strong>
          {preview && (
            <span className="hover-forecast" title="未计可选饰品与后续结算">
              {preview.rolled &&
                " 命中 " + preview.hits * 10 + "%（含暴击 " + preview.criticals * 10 + "%）"}
              {preview.effect === "damage" &&
                preview.hit.length > 0 &&
                " 伤害 " + preview.hit.join("/")}
              {preview.effect === "damage" &&
                preview.critical.length > 0 &&
                " 暴击 " + preview.critical.join("/")}
            </span>
          )}
          · {active.elevation === "high" ? "高地" : active.elevation === "low" ? "低地" : "平地"} ·
          占用{" "}
          {living
            .filter((e) => e.areaId === active.id)
            .reduce((n, e) => n + (e.side === "hero" ? 1 : (e.stanceSlots ?? 0)), 0)}
          /{active.capacity} 格 · 相邻 {active.adjacent.join(" · ") || "无"}
          {!atDestination && terrain.benefit && <p className="can-pick">{terrain.benefit}</p>}
          {!atDestination &&
            terrainNotes(terrain).map((note) => (
              <p key={note} className="caution">
                {note}
              </p>
            ))}
          {pick.through || pick.mustLeave ? (
            <p className="caution">
              {pick.through ? "仅可经过，继续选下一步" : "临时停留，下一行动必须离开"}
            </p>
          ) : pick.reason && !atDestination ? (
            <p className="caution">
              {hovered ? "检查 " + name(hovered) + " · " : "检查 " + active.id + " 区 · "}
              {pick.reason}
            </p>
          ) : pick.choose ? (
            <p className="can-pick">{pick.selected ? "已选中 · 再次点选可取消" : input.hint}</p>
          ) : null}
          {renderEffects(active)}
        </section>
      </BattleRoomTileBoard>
    </section>
  );
}
