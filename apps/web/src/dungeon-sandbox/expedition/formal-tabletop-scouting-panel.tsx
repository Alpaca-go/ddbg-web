import { useDungeonStore } from "../store";
import { dungeonChoiceActor } from "../../shared/dungeon-choice-actor";
import { useTabletopFormalUi as usePartyControls } from "../../tabletop/tabletop-formal-ui-context";
import { ProvisionIcon } from "../../card-art/provision-icon";
import { ExplorationRolls, rollLabel } from "./exploration-dice";
import { OnStage, RouteReview } from "../formal/exploration-stage";
import { AreaEffects } from "../../battle/area-effects";
import { areaTerrain, terrainNotes } from "../../battle/terrain";
import { focusNewDecision } from "./focus-new-decision";
import { roomLayoutPreview } from "../../battle/resolve-battle-room-tile-id";
import { playerText, partyName } from "../../shared/hero-name";
import { explorationResult, playerEvent } from "../player-event";
import {
  RuinsBossRoomActions,
  ruinsBossRoomEntryVisible,
  locationBossRoomName,
} from "./ruins-boss-room-actions";
import { DarkestBossRoomActions, darkestBossRoomEntryVisible } from "./darkest-boss-room-actions";
import { ExpeditionStartActions } from "./expedition-start-actions";
import { CoreTrinketActions } from "../../shared/core-trinket-actions";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  revealedRoomAreas,
  canSetDungeonStances,
  dungeonProvisionWindow,
  hasUnfinishedObjectiveHere,
  readRoomTile,
  readCampPlan,
  explorationCost,
  readActiveStygianRoom,
} from "@ddbg/engine";
import type { DungeonState, PendingChoice } from "@ddbg/engine";
import { readBasicQuest } from "../../../../../packages/data/src/shared/quests/basic-quests";

import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { cachedPrintCurioUrl, lookupPrintCurioFace } from "../../card-art/resolve-print-curio-art";
import { MonsterCardFace } from "../../card-art/monster-card-face";
import { RoomCardFace } from "../../card-art/room-card-face";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { SemanticTextLines } from "../../shared/semantic-icon-badge";
import { DungeonStanceOrder } from "./dungeon-stance-order";
import { provisionTallyLine } from "./provision-tally";
import { CurioRowItem } from "./curio-row-item";
import type { CurioCard } from "../../../../../packages/data/src/shared/curios/curio";
import type { DungeonViewProps } from "../view-props";
import { CurioRisk } from "../../shared/condition-advice";
import { dungeonFlowStep } from "../../tabletop/phase/dungeon-flow-step";
import { ReplacementHeroActions } from "./replacement-hero-actions";
import {
  roomDeckSummary,
  deployedMonsterName,
  ScoutingPendingChoice,
  ScoutingProvisionFieldset,
  ScoutingRoomResolutionNotice,
  ScoutingRoomEntryActions,
  formatConditionsLine,
  formatStatusStacksLine,
} from "./scouting-shared-blocks";

function CurioBlock({
  card,
  curio,
  heroLabel,
  deckLength,
  discardLength,
  pendingChoice,
  variant,
  onInspect,
}: {
  readonly card: CurioCard;
  readonly curio: NonNullable<NonNullable<DungeonState["curio"]>["active"]>;
  heroLabel: string;
  readonly deckLength: number;
  readonly discardLength: number;
  readonly pendingChoice: PendingChoice | null | undefined;
  readonly variant: "active" | "settled";
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  const header = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (variant === "active" && !pendingChoice) focusNewDecision(header.current);
  }, [variant, card.id, pendingChoice]);
  const testId = variant === "active" ? "dungeon-curio" : "dungeon-curio-settled";
  const curioArt = lookupPrintCurioFace(card.id, "front");
  const curioArtUrl = curioArt ? cachedPrintCurioUrl(curioArt.faceEntry) : undefined;
  return (
    <div className="panel" data-testid={testId} data-curio-variant={variant}>
      <div className="dungeon-room-card-row">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看奇物卡 ${card.name}`}
          onClick={() =>
            onInspect({
              title: `奇物 · ${card.name}`,
              subtitle: `p${card.source.page} · ${curio.protected ? "抽卡前已使用火把" : "未使用火把"}`,
              imageUrl: curioArtUrl,
              imageAlt: card.name,
              summaryZh: card.text,
              textLines: card.rows.map((r) => r.printed),
            })
          }
        >
          <CoreboxPrintCardFace deck="curio" cardId={card.id} label={card.name} />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
        <div>
          <h3 ref={header} tabIndex={-1}>
            {variant === "settled" ? "已结算 · " : ""}
            奇物 · {card.name}
            {variant === "active" ? "" : ` · p${card.source.page}`}
          </h3>
          <p>
            {heroLabel} · <ProvisionIcon face="torch" />
            {curio.protected ? "已用火把防护" : "未用火把防护"}
            {variant === "settled" && (
              <>
                {" "}
                · 牌池剩余 {deckLength} · 弃牌 {discardLength}
              </>
            )}
          </p>
        </div>
      </div>
      {variant === "active" && (
        <>
          <ul className="curio-row-list">
            {card.rows.map((r, i) => (
              <CurioRowItem key={i} row={r} protectedByTorch={curio.protected} />
            ))}
          </ul>
          <p className="muted tt-curio-rules-hint">
            {curio.protected ? "已忽略负面效果。" : "抽牌后不能补用火把。"}英雄死亡会取消剩余效果。
          </p>
          <p className="tt-curio-teaser">{card.text}</p>
        </>
      )}
      {variant === "active" && curio.blockedReason && <p role="status">{curio.blockedReason}</p>}
      {variant === "settled" && (
        <details>
          <summary>查看奇物卡面全文与行效果</summary>
          <p>{card.text}</p>
          <ul className="curio-row-list">
            {card.rows.map((r, i) => (
              <CurioRowItem key={i} row={r} protectedByTorch={curio.protected} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function revealTool(event: React.SyntheticEvent<HTMLDetailsElement>) {
  const panel = event.currentTarget;
  if (panel.open) panel.scrollIntoView({ block: "nearest" });
}
export function FormalTabletopScoutingPanel({
  navigation,
  game,
  dispatch,
  events,
  pendingChoice,
}: Pick<DungeonViewProps, "game" | "dispatch" | "events" | "commands"> & {
  readonly navigation?: React.ReactNode;
  readonly pendingChoice: PendingChoice | null | undefined;
}) {
  const acting = dungeonChoiceActor(game.dungeon);
  const [selectedReceiver, pickReceiver] = useState<{ actor: string | undefined; id: string }>();
  const provisionTarget =
    selectedReceiver?.actor === acting && selectedReceiver
      ? selectedReceiver.id
      : (acting ?? "hero-0");
  const setProvisionTarget = (id: string) => pickReceiver({ actor: acting, id });
  const partyClick = usePartyControls()?.partyClick;
  useLayoutEffect(() => {
    if (!partyClick) return;
    partyClick.current = (id) => {
      pickReceiver({ actor: acting, id });
      return false;
    };
    return () => {
      partyClick.current = null;
    };
  }, [partyClick, acting]);
  const [inspectPayload, setInspectPayload] = useState<CardInspectPayload | null>(null);
  const d = game.dungeon!;

  const areas = useMemo(() => revealedRoomAreas(d), [d]);
  const quest = readBasicQuest(d.questDistribution);

  const camp = readCampPlan(d);
  const guards = d.darkest?.ordinaryDeployment ?? d.monsterPool?.active;
  const briefing = d.phase === "awaitingRoom" && !!d.roomCards?.active?.tileId && !pendingChoice;
  const activeCurio = d.curio?.active;
  const activeCurioCard = activeCurio
    ? d.curio!.cards.find((c) => c.id === activeCurio.cardId)
    : undefined;
  const lastCurio = d.curio?.last;
  const lastCurioCard = lastCurio
    ? d.curio!.cards.find((c) => c.id === lastCurio.cardId)
    : undefined;

  const settledRolls =
    d.exploration?.rolls?.filter((r) => r.resolved).map((r) => rollLabel(game, r)) ?? [];

  const pendingBlock = (
    <ScoutingPendingChoice
      game={game}
      pendingChoice={pendingChoice}
      gold={d.gold}
      dispatch={dispatch}
    />
  );

  const eventLine = events.map((event) => playerEvent(game, event)).join("；");
  const log = useDungeonStore((s) => s.eventLog);
  const result = explorationResult(game, events, log);

  const selectingRoute = /^dungeon-(route|backtrack):/.test(pendingChoice?.id ?? "");
  const rolling = /^dungeon-(die|hazard):/.test(pendingChoice?.id ?? "");
  const gear = d.trinkets?.incoming && pendingChoice?.id.startsWith("dungeon-trinket:");
  const remaining = d.exploration?.rolls?.some((r) => !r.resolved) && !rolling && (
    <ExplorationRolls game={game} />
  );
  const card = activeCurioCard && activeCurio && (
    <CurioBlock
      card={activeCurioCard}
      curio={activeCurio}
      heroLabel={partyName(game, activeCurio.heroId ?? "")}
      deckLength={d.curio!.deck?.length ?? 24}
      discardLength={d.curio!.discard.length}
      pendingChoice={pendingChoice}
      variant="active"
      onInspect={setInspectPayload}
    />
  );
  const feedback = result && (
    <aside className="exploration-result" aria-label="上一步探索结果" aria-live="polite">
      <b>上一步</b> {result}
    </aside>
  );
  return (
    <div className="tt-scouting-tabletop panel">
      <div className="tt-scouting-tabletop__decisions" data-testid="dungeon-exploration-decisions">
        <h2>
          {gear
            ? "分配饰品"
            : activeCurio && !pendingChoice
              ? "结算奇物"
              : pendingChoice?.id.startsWith("dungeon-rest:")
                ? "营火休息"
                : pendingChoice?.id.startsWith("dungeon-exit:")
                  ? "确认离开地牢"
                  : briefing
                    ? "房间部署"
                    : rolling
                      ? "探索骰"
                      : pendingChoice
                        ? selectingRoute
                          ? "预览路线"
                          : "待选决策"
                        : d.phase === "ready"
                          ? "选择行动"
                          : d.phase === "awaitingHazards"
                            ? "路线已选定"
                            : d.phase === "awaitingRoom"
                              ? "进入房间"
                              : "探索行动"}
        </h2>
        {!rolling && !gear && feedback}
        {d.mustLeaveRoomId === d.position && (
          <p className="tt-alert" role="status">
            战斗按逃跑收尾：本房间未清理，须先离开才能再次进入。
          </p>
        )}
        {d.phase === "awaitingRoom" &&
          !pendingChoice &&
          d.rooms.some((r) => r.revealed && r.id === d.position && r.kind === "trap") && (
            <p>
              陷阱房 · 每人分配 {d.explorationSetup?.dungeonLevel}{" "}
              点到伤口或压力。不能用工具抵消，再次进入仍会触发。
            </p>
          )}
        {!selectingRoute && pendingBlock}
        {rolling && feedback}
        {events.at(-1)?.type === "commandRefused" && (
          <p role="alert">{playerText(game, events.at(-1)!.message)}</p>
        )}
        {d.phase === "ready" && !pendingChoice && !hasUnfinishedObjectiveHere(d) && (
          <p>
            {d.scoutBonus
              ? "已获侦察减骰。"
              : d.layout.nodes.some((n) => n.id === d.position && n.kind === "room")
                ? "侦察前先确认压力消耗。"
                : null}
            下段探索通常每人 {explorationCost(d).dicePerHero} 骰。
          </p>
        )}
        {d.phase === "awaitingHazards" && d.exploration && !d.exploration.rolls && (
          <p>
            {d.position} → {d.exploration.to} · 每人 {d.exploration.dicePerHero}{" "}
            骰，结算危险后抵达。
          </p>
        )}
        {!briefing && navigation}
        {d.phase === "blockedPressure" && (
          <button onClick={() => dispatch({ type: "resolveDungeonPressure" })}>恢复意志检定</button>
        )}
        <ScoutingRoomEntryActions
          d={d}
          currentRoom={d.rooms.find((r) => r.id === d.position)}
          pendingChoice={pendingChoice}
          dispatch={dispatch}
        />
        <ScoutingRoomResolutionNotice d={d} alertStyle log={log} />
        {d.roomCards?.active &&
          (() => {
            const active = d.roomCards.active;
            const bossRoomName = locationBossRoomName(active.cardId);
            if (bossRoomName) {
              return (
                <div className="panel" data-testid="dungeon-room-card">
                  <div className="dungeon-room-card-row">
                    <RoomCardFace roomCardId={active.cardId} label={bossRoomName} />
                    <div>
                      <h3>{bossRoomName}</h3>
                      <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
                    </div>
                  </div>
                </div>
              );
            }
            const roomCard = d.roomCards.cards.find((c) => c.id === active.cardId);
            if (!roomCard) return null;
            const stygianCard = readActiveStygianRoom(d);
            const label = stygianCard ? `${stygianCard.name} · Stygian` : roomCard.name;
            const layout = roomLayoutPreview(active.tileId);
            const presence = areas.filter((a) => a.feelingThePresence);
            const expansion = layout && !["ruins", "darkest"].includes(layout.location);
            return (
              <div className="panel room-brief" data-testid="dungeon-room-card">
                <div className="dungeon-room-card-row">
                  {!briefing && (
                    <RoomCardFace
                      key={stygianCard?.id ?? roomCard.id}
                      roomCardId={stygianCard?.id ?? roomCard.id}
                      label={label}
                    />
                  )}
                  <div>
                    <h3>{label}</h3>
                    {layout && (
                      <p>
                        英雄起点 {layout.starts.join("、")} · {layout.count} 区
                      </p>
                    )}
                    {!ruinsBossRoomEntryVisible(d) &&
                      !darkestBossRoomEntryVisible(d) &&
                      active.blockedReason &&
                      !d.monsterPool?.active &&
                      !active.tileId && (
                        <p role="status">{playerText(game, active.blockedReason)}</p>
                      )}
                    <div className="room-rules">
                      {layout && layout.special.length > 0 && (
                        <strong>特殊区域 · {layout.special.join("、")}</strong>
                      )}
                      <details key={active.cardId}>
                        <summary>查看房间原文与图标</summary>
                        <SemanticTextLines lines={(stygianCard ?? roomCard).printedLines} />
                      </details>
                    </div>
                    <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
                    <DarkestBossRoomActions dungeon={d} dispatch={dispatch} />
                  </div>
                </div>
                {areas.map((area) => {
                  const same =
                    area.feelingThePresence && !expansion
                      ? presence.filter(
                          (a) =>
                            a.feelingThePresenceStressPerNegativeQuirk ===
                            area.feelingThePresenceStressPerNegativeQuirk,
                        )
                      : [];
                  if (same.length && same[0] !== area) return null;
                  const terrain = expansion ? areaTerrain(game, area) : undefined;
                  return (
                    <div className="room-danger" key={area.id}>
                      <strong>{same.length ? same.map((a) => a.id).join("、") : area.id} 区</strong>
                      {terrain ? (
                        [...terrainNotes(terrain), terrain.benefit].map(
                          (note) => note && <p key={note}>{note}</p>,
                        )
                      ) : (
                        <AreaEffects
                          area={area}
                          battle={undefined}
                          collectorLootPending={false}
                          preview
                        />
                      )}
                    </div>
                  );
                })}
                {guards && (
                  <div data-testid="dungeon-monsters">
                    <h3>守卫 · {guards.monsters.length} 名</h3>
                    <div className="room-enemies">
                      {guards.monsters.map((m, i) => {
                        const name = deployedMonsterName(d, m.cardId);
                        return (
                          <div key={m.instanceId} className="dungeon-monster-deploy-row">
                            <MonsterCardFace monsterCardId={m.cardId} label={name} size="chip" />
                            <span className="guard-number">{i + 1}</span>
                            <p>
                              <strong>{name}</strong>
                              <span>区域 {m.areaId}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                    {d.questDistribution?.questId === "quest:p009" &&
                      guards.monsters.length === 2 && (
                        <p>
                          {guards.monsters.reduce(
                            (message, m) =>
                              message.replaceAll(m.cardId, deployedMonsterName(d, m.cardId)),
                            guards.blockedReason,
                          )}
                        </p>
                      )}
                  </div>
                )}
              </div>
            );
          })()}
        {briefing && navigation}
        {activeCurio && !pendingChoice && <CurioRisk game={game} />}
        {gear ? (
          <div className="gear-source">
            <RouteReview game={game} />
            {(card || remaining) && (
              <details>
                <summary>
                  回看{card && "奇物 " + activeCurioCard?.name}
                  {remaining && " · 本段探索骰"}
                </summary>
                {card}
                {remaining}
              </details>
            )}
            {feedback}
          </div>
        ) : card ? (
          <>
            <OnStage>{card}</OnStage>
            {d.phase === "awaitingCurio" && !pendingChoice && (
              <button
                type="button"
                className="map-primary"
                onClick={() => dispatch({ type: "resolveDungeonCurio" })}
              >
                结算当前奇物
              </button>
            )}
            {remaining}
          </>
        ) : (
          <OnStage>{remaining}</OnStage>
        )}
        <ReplacementHeroActions game={game} dispatch={dispatch} />
      </div>

      <div className="tt-scouting-tabletop__commands" data-testid="dungeon-exploration-commands">
        {d.phase === "awaitingProvisions" && (
          <ExpeditionStartActions
            dungeon={d}
            formal={true}
            pending={!!pendingChoice}
            dispatch={dispatch}
          />
        )}
        <CoreTrinketActions game={game} send={dispatch} />
        {canSetDungeonStances(game) && (
          <details name="exploration-tools" className="exploration-tool" onToggle={revealTool}>
            <summary>
              调整站位 <small>掷骰前免费</small>
            </summary>
            <DungeonStanceOrder game={game} dispatch={dispatch} />
          </details>
        )}
        {dungeonProvisionWindow(d) && (
          <details name="exploration-tools" className="exploration-tool" onToggle={revealTool}>
            <summary>
              使用补给 <small>选择接收英雄和效果</small>
            </summary>
            <ScoutingProvisionFieldset
              d={d}
              provisionTarget={provisionTarget}
              setProvisionTarget={setProvisionTarget}
              dispatch={dispatch}
            />
          </details>
        )}
      </div>

      <details
        name="exploration-tools"
        className="tt-scouting-tabletop__archive"
        data-testid="dungeon-exploration-archive"
      >
        <summary>探索记录与牌池</summary>
        <p data-testid="dungeon-checkpoint">{dungeonFlowStep(game)}</p>
        <p data-testid="dungeon-bonus">
          下一次探索：每人 {explorationCost(d).dicePerHero} 骰 · {d.mode}
        </p>
        <p data-testid="dungeon-firewood">
          {quest?.name ?? "任务"} 柴火：
          {(d.darkest?.excavation?.originalRest ?? d.rest)?.used
            ? "已弃置"
            : camp && camp.total > 0
              ? `可用（${camp.total}点）`
              : "无柴火"}
        </p>
        <p data-testid="dungeon-provision-count">
          公共补给（{d.explorationSetup!.provisions.length}/16）
        </p>
        <p data-testid="dungeon-provisions">剩余补给：{provisionTallyLine(d)}</p>
        <p data-testid="dungeon-gold">共享金币：{d.gold}</p>
        <p data-testid="dungeon-pressure">
          {d.heroes
            .map(
              (h) =>
                `${partyName(game, h.id)} 压力 ${h.stress} · 伤口 ${h.wounds}/${h.life}${h.dead ? "（阵亡）" : ""}`,
            )
            .join(" · ")}
        </p>
        <p data-testid="dungeon-conditions">{playerText(game, formatConditionsLine(d))}</p>
        <p data-testid="dungeon-status-stacks">{playerText(game, formatStatusStacksLine(d))}</p>
        {settledRolls.length > 0 && (
          <p data-testid="dungeon-rolls-settled">{playerText(game, settledRolls.join(" · "))}</p>
        )}
        {lastCurioCard && lastCurio && (
          <CurioBlock
            card={lastCurioCard}
            curio={lastCurio}
            heroLabel={partyName(game, lastCurio.heroId ?? "")}
            deckLength={d.curio!.deck?.length ?? 24}
            discardLength={d.curio!.discard.length}
            pendingChoice={pendingChoice}
            variant="settled"
            onInspect={setInspectPayload}
          />
        )}
        {d.roomCards?.active &&
          (() => {
            const active = d.roomCards.active;
            const roomCard = d.roomCards.cards.find((c) => c.id === active.cardId);
            if (!roomCard) return null;
            const stygianCard = readActiveStygianRoom(d);
            const printedCard = stygianCard ?? roomCard;
            const selectedTile = readRoomTile(roomCard, active.tileId);
            return (
              <details>
                <summary>
                  房间牌池与印刷转录（{roomCard.name}
                  {stygianCard && " · Stygian"}）
                </summary>
                <p>
                  {roomDeckSummary(roomCard.location, d.roomCards.deck)} · 印刷页{" "}
                  {printedCard.source.page}
                </p>
                {active.tileId && selectedTile.status === "matched" && (
                  <p>
                    部署：英雄{" "}
                    {[...new Set(Object.values(selectedTile.deployment.heroes))].join(" / ")}；怪物{" "}
                    {[...new Set(Object.values(selectedTile.deployment.monsters))].join(" / ")}
                  </p>
                )}
                <SemanticTextLines lines={printedCard.printedLines} />
              </details>
            );
          })()}
        {d.monsterPool?.active && (
          <p>
            怪物池余牌 {d.monsterPool.remaining?.length ?? "—"} · 弃牌{" "}
            {d.monsterPool.discarded.length}
          </p>
        )}
        {eventLine ? (
          <p data-testid="dungeon-events">{eventLine}</p>
        ) : (
          <p data-testid="dungeon-events" className="muted">
            暂无本回合事件文本（完整记录见顶栏「日志」）。
          </p>
        )}
      </details>
      <CardInspectModal payload={inspectPayload} onClose={() => setInspectPayload(null)} />
    </div>
  );
}
