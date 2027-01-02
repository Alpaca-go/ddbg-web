import { BattleDiceOverlay } from "./battle-dice";
import { BattleImpacts } from "./battle-impacts";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import { useDisclosureDismiss } from "../shared/use-disclosure-dismiss";
import { IncomingAttack, PartyImpact } from "./incoming-attack";
import type { monsterForecast } from "@ddbg/engine";
import { AidIcon } from "../card-art/player-aid-icon";
import { StatusTray } from "../shared/status-tray";
import { ChangeNote, type UnitChanges } from "./unit-changes";
import {
  BossWatch,
  monsterNumbers,
  rosterUnits,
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
import { TileWall } from "./tile-wall";
import { useBoardKeys } from "./board-keys";
import { BattleActionArrows } from "./battle-action-arrows";
import type { Aim } from "./battle-intent";

type Area = BattleState["areas"][number];
type Entity = BattleState["entities"][number];
export type Pick = {
  areaChoice?: "add" | "replace";
  nextTargets?: readonly string[];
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
  alert?: ReactNode;
  context?: ReactNode;
  report?: ReactNode;
  prepareSupplies?: (id: string) => void;
  changes?: UnitChanges | undefined;
  moving?: boolean;
  quickBattle?: boolean;
  hideArrows?: boolean;
  dockTarget?: string;
  aiming?: {
    selection: Aim;
    skill: import("@ddbg/engine").HeroSkillCardView;
    targets: readonly string[];
  };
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
  const roomInfo = useDisclosureDismiss();
  const feedback = useTabletopFormalUi()?.feedback;
  const zoneInfo = useDisclosureDismiss();
  const [collapse, fold] = useState(false);
  const [rosterView, showRoster] = useState<BattleState>();
  const [foes, showFoes] = useState(false);
  const [allies, showAllies] = useState(false);
  const [focus, setFocus] = useState<{
    area: string;
    entity?: string;
    scope: string;
    selection: Aim | undefined;
  }>();

  const actor = battle.entities.find((e) => e.id === actorId);
  const living = battle.entities.filter((e) => !e.dead);
  const history = feedback?.selected;
  const ghosts = history
    ? [...history.positions].filter(
        ([id, area]) =>
          history.ids.includes(id) && !living.some((e) => e.id === id && e.areaId === area),
      )
    : [];
  const recordFocus = (id: string) => {
    if (!history?.ids.includes(id)) return;
    if (history.trace?.actor === id) return "actor";
    if (history.trace?.targets.includes(id)) return history.trace.theme;
    const impacts = history.impacts.filter((p) => p.id === id);
    return impacts.some((p) => p.tone === "heal" || p.tone === "relief")
      ? "support"
      : impacts.length
        ? "attack"
        : "actor";
  };
  const areaPieces = new Set(living.filter(isAbsoluteNothingnessEntity));
  const roster = rosterUnits(battle.entities);
  const group = (side: Entity["side"]) => roster.filter((e) => e.side === side);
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
  const needsAllies = group("hero").some(relevant);
  // 混合目标保留双方。移动、宝箱、换姿态与怪物预告优先展示当前决定。
  const supporting = needsAllies && !group("monster").some(relevant);
  const contextual = !!(input.context || input.plan);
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
  const map = tacticalMap(battle.areas, roomTileId, input.path);
  const wallNote = (id: string) => (id === "E" || id === "F" ? map.wall?.note : undefined);
  const zoneNote = pick.through
    ? "仅可经过，继续选下一步"
    : pick.mustLeave
      ? "临时停留，下一行动必须离开"
      : !atDestination
        ? (pick.reason ??
          (terrainNotes(terrain).join(" · ") || terrain.benefit || wallNote(active.id)))
        : undefined;
  const preview = hovered && pick.preview?.().find((row) => row.targetId === hovered.id);
  const plan = input.plan;
  // 只在本次怪物行动临时让出意图区，新决策默认显示提示。
  const rosterOnly = !!plan && !collapse && rosterView === battle;
  const plannedRoute =
    plan?.routes.length === 1
      ? plan.routes[0]
      : plan?.routes.find((path) => path.at(-1) === focus?.area);
  // 使用本次选中对象区分连续点选与取消，不把上次悬停误作新预览。
  const scope = JSON.stringify([actorId, input.aiming?.skill.id, input.path, input.moving]);
  const withFocus = (area: string, entity?: string) => {
    const enter = () =>
      setFocus({ area, scope, selection: input.aiming?.selection, ...(entity && { entity }) });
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
    <BattleActionArrows
      key={map.room ?? battle.areas.map((a) => a.id).join("/")}
      edges={map.edges}
      history={history}
      data-history={history ? (history.preview ? "preview" : "live") : undefined}
      data-still={feedback?.off}
      input={input}
      actorId={actor?.dead ? undefined : actorId}
      living={living}
      focused={
        focus?.scope === scope && focus.selection === input.aiming?.selection ? focus : undefined
      }
      className="tactical-overlay"
      role="group"
      aria-label="棋盘区域与棋子"
      {...boardKeys.group}
    >
      <TileWall wall={map.wall} />
      {battle.areas.map((a) => {
        const [x, y] = map.points.get(a.id)!;
        const occupants = living.filter((e) => e.areaId === a.id);
        const option = input.area(a.id);
        const effects = input.terrain?.(a) ?? {};
        const notes = terrainNotes(effects);
        const wall = wallNote(a.id);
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
            data-feature={
              a.circleOfPower ? "monster-heal" : effects.benefit ? "benefit" : undefined
            }
            data-transit={a.zeroCapacity || option.through || option.mustLeave}
            data-portal={a.teleporter}
            data-crowded={occupants.length > 4 && !map.strips?.includes(a.id)}
            data-area={a.id}
            data-record-area={
              history?.impacts.some((p) => p.area === a.id) ||
              history?.trace?.path?.includes(a.id) ||
              undefined
            }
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
              title={[a.id, ...notes, effects.benefit, wall, option.reason]
                .filter(Boolean)
                .join(" · ")}
              aria-label={`区域 ${a.id}，相邻 ${a.adjacent.join("、") || "无"}${token && "，" + token + count}${a.teleporter ? "，传送区" : ""}${notes.length ? "，" + notes.join("，") : ""}${effects.benefit ? "，" + effects.benefit : ""}`}
              aria-description={
                [option.reason ?? (option.choose ? input.hint : undefined), wall]
                  .filter(Boolean)
                  .join(" · ") || undefined
              }
              {...withFocus(a.id)}
              onClick={() => {
                option.choose?.();
              }}
            >
              {a.id}
              {effects.benefit && (
                <i aria-hidden="true" className="zone-benefit" title={effects.benefit}>
                  {a.circleOfPower ? "敌疗" : a.lootTheChest ? "箱" : a.shamblerAltar ? "坛" : "惠"}
                </i>
              )}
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
                    data-unit-id={e.id}
                    data-record-focus={
                      ghosts.some(([id]) => id === e.id) ? undefined : recordFocus(e.id)
                    }
                    data-area-piece={areaPieces.has(e) || undefined}
                    data-testid={"area-occupant-" + e.id}
                    {...boardKeys.item(e.id)}
                    data-actor={e.id === actorId}
                    data-threatened={threatened(e.id)}
                    data-pick={tone(input.entity(e.id))}
                    data-area-choice={input.entity(e.id).areaChoice}
                    aria-label={`${name(e)} · 区域 ${a.id}`}
                    aria-pressed={input.entity(e.id).selected}
                    aria-description={
                      input.entity(e.id).reason ??
                      (input.entity(e.id).choose ? input.hint : undefined)
                    }
                    title={[
                      name(e),
                      input.entity(e.id).areaChoice === "replace"
                        ? "切换区域将替换已选目标"
                        : input.entity(e.id).areaChoice === "add"
                          ? "同区追加目标"
                          : "",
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
                    <span className="moving-piece">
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
                    </span>
                  </button>
                ))}
              </div>
            )}
            {ghosts.some(([, area]) => area === a.id) && (
              <div
                className="record-ghosts"
                data-left={x > 58 || (x > 20 && occupants[0]?.id === history?.trace?.actor)}
                aria-hidden="true"
              >
                {ghosts
                  .filter(([, area]) => area === a.id)
                  .map(([id]) => {
                    const unit = battle.entities.find((e) => e.id === id);
                    return (
                      <span key={id} data-record-ghost={id} data-record-focus={recordFocus(id)}>
                        {unit ? <TokenFace e={unit} fallback={badge(unit)} /> : "×"}
                      </span>
                    );
                  })}
              </div>
            )}
          </div>
        );
      })}
      {feedback && <BattleImpacts feedback={feedback} battle={battle} map={map} />}
      <BattleDiceOverlay />
    </BattleActionArrows>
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
            <details className="room-info" ref={roomInfo}>
              <summary title={label + " · 操作提示与上一步记录"}>
                <h2>{label}</h2>
              </summary>
              <div>
                <strong>{label}</strong>
                <p>
                  {input.hint}
                  {battle.areas.some((a) => a.teleporter) && (
                    <small className="portal-hint"> · 虚线为传送</small>
                  )}
                </p>
                {input.notice}
                {input.result && !input.forecast?.length && !input.context && (
                  <p className="battle-outcome" aria-label="上一步结算" aria-live="polite">
                    {input.result}
                    <PartyImpact changes={input.changes} battle={battle} name={entityName} />
                  </p>
                )}
              </div>
            </details>
            {!input.report && (
              <div className="rank-controls">
                <button
                  type="button"
                  className="collapse-ranks"
                  title={collapse ? "展开站位名单" : "收起站位名单"}
                  aria-label={collapse ? "展开站位名单" : "收起站位名单"}
                  aria-expanded={!collapse}
                  onClick={() => fold((previous) => !previous)}
                >
                  <strong>
                    {supporting
                      ? "我方 · " + group("hero").length
                      : "敌方 · " + group("monster").length}
                  </strong>
                </button>
                {!collapse && plan && (
                  <button
                    type="button"
                    aria-label={rosterOnly ? "查看意图" : "完整名单"}
                    onClick={() => showRoster(rosterOnly ? undefined : battle)}
                  >
                    <span className="rank-prefix">{rosterOnly ? "查看" : "完整"}</span>
                    {rosterOnly ? "意图" : "名单"}
                  </button>
                )}
                {!collapse && supporting && group("monster").length > 0 && (
                  <button type="button" aria-pressed={foes} onClick={() => showFoes(!foes)}>
                    {foes ? "收起敌方" : "显示敌方"}
                  </button>
                )}
                {!collapse && !needsAllies && (
                  <button
                    type="button"
                    aria-label={allies ? "收起我方" : "显示我方"}
                    aria-pressed={allies}
                    onClick={() => showAllies(!allies)}
                  >
                    <span className="rank-prefix">{allies ? "收起" : "显示"}</span>我方
                  </button>
                )}
              </div>
            )}
          </>
        }
        zoomDetails={
          <div className="zoom-readout" aria-live="polite">
            <b>
              {hovered ? name(hovered) + " · " : ""}
              {active.id}
            </b>
            {input.path.length > 0 && <p>{input.path.join(" → ")}</p>}
            {pick.distance != null && " · 距离 " + pick.distance + " · "}
            {pick.through
              ? "仅可经过，继续选下一步"
              : pick.mustLeave
                ? "下一行动必须离开"
                : (pick.reason ?? input.hint)}
            {input.confirmAfterZoom && " · 关闭后确认"}
            <div>{[...terrainNotes(terrain), terrain.benefit].filter(Boolean).join(" · ")}</div>
            {wallNote(active.id)}
          </div>
        }
      >
        <div className="battle-context">
          <BossWatch
            pounder={input.pounder}
            room={map.room}
            battle={battle}
            phase={input.phase}
            name={name}
            changes={input.changes}
          />
          {input.alert}
          {!rosterOnly && input.context}
          {plan && !rosterOnly && (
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
        </div>
        {input.report ?? (
          <>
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
                      const estimate = input.forecast?.find((f) => f.targetId === e.id);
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
                            title={[name(e), unitConditions(e), target.reason]
                              .filter(Boolean)
                              .join(" · ")}
                            onClick={() => chooseEntity(e)}
                          >
                            <TokenFace e={e} fallback={badge(e)} />
                            <span className="unit-summary">
                              <strong className="unit-name">{name(e)}</strong>
                              {note && (
                                <span className={note === "可选" ? "sr-only" : "unit-target"}>
                                  {target.selected && side === "monster" ? (
                                    <>
                                      <span aria-hidden="true">✓</span>
                                      <span className="sr-only">{note}</span>
                                    </>
                                  ) : (
                                    note
                                  )}
                                </span>
                              )}
                              {!estimate && (
                                <ChangeNote change={input.changes?.individual.get(e.id)} />
                              )}

                              <span className="unit-vitals">
                                {side === "monster" &&
                                  !areaPiece &&
                                  !e.oneBodyPoolId &&
                                  life.percent !== undefined && (
                                    <span className="unit-health" aria-hidden="true">
                                      <span style={{ width: life.percent + "%" }} />
                                    </span>
                                  )}

                                {areaPiece ? (
                                  <span>占 1 格 · 不可作为攻击目标</span>
                                ) : e.oneBodyPoolId ? (
                                  <span className="unit-life">共用生命</span>
                                ) : (
                                  <span className="unit-life">
                                    <span className="sr-only">生命 </span>
                                    {life.text}
                                  </span>
                                )}
                              </span>
                              <small className="unit-stats">
                                <span className="unit-posture">
                                  {areaPiece
                                    ? "区域棋子"
                                    : e.stance
                                      ? stanceLabelZh(e.stance)
                                      : "—"}
                                  {e.side === "monster" && !areaPiece && unitConditions(e) && (
                                    <span className="foe-status" title={unitConditions(e)}>
                                      <StatusTray stacks={e.statusStacks ?? []} id={e.id} />
                                      {e.innateProtection && <AidIcon kind="protection" />}
                                      {[
                                        e.guard && "守护",
                                        e.innateProtection && "防护",
                                        e.untargetable && "不可作为攻击目标",
                                      ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </span>
                                  )}
                                </span>
                                <span className="unit-area">
                                  区域 {e.areaId}
                                  {target.distance != null && side === "monster" && (
                                    <span className="target-distance">
                                      {" "}
                                      · 距离 {target.distance}
                                    </span>
                                  )}
                                </span>
                              </small>
                              {estimate && <AimResult row={estimate} />}
                              {supporting && side === "hero" && !!e.statusStacks?.length && (
                                <small className="hero-status-note">{unitConditions(e)}</small>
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
          </>
        )}
        <section className="zone-readout" aria-live="polite">
          <details ref={zoneInfo}>
            <summary>
              <span className="zone-line">
                <strong className="zone-name">
                  {active.id}
                  {pick.distance != null && " · 距离 " + pick.distance}
                  {active.teleporter && " · 传送区"}
                  {active.zeroCapacity && " · 容量为零"}
                </strong>
                ·{" "}
                {active.elevation === "high"
                  ? "高地"
                  : active.elevation === "low"
                    ? "低地"
                    : "平地"}{" "}
                · 占用{" "}
                {living
                  .filter((e) => e.areaId === active.id)
                  .reduce((n, e) => n + (e.side === "hero" ? 1 : (e.stanceSlots ?? 0)), 0)}
                /{active.capacity} 格 · 相邻 {active.adjacent.join(" · ") || "无"}
              </span>
              {preview ? (
                <AimResult row={preview} hover />
              ) : terrain.benefit && active.circleOfPower ? (
                <span className="zone-short" title={terrain.benefit}>
                  {terrain.benefit}
                </span>
              ) : (
                zoneNote && (
                  <span className="zone-short" title={zoneNote + " · 展开区域详情"}>
                    {zoneNote}
                  </span>
                )
              )}
            </summary>
            <div className="zone-info">
              <strong>
                {hovered ? name(hovered) + " · " : ""}区域 {active.id}
              </strong>
              <p>相邻 {active.adjacent.join(" · ") || "无"}</p>
              {wallNote(active.id) && <p className="caution">{wallNote(active.id)}</p>}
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
            </div>
          </details>
        </section>
      </BattleRoomTileBoard>
    </section>
  );
}
