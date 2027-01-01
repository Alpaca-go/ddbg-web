import { DeploymentMap } from "./deployment-map";
import { ExplorationStage, RouteReview } from "./exploration-stage";
import { focusedRoll } from "../../shared/dungeon-choice-actor";
import { focusNewDecision } from "../expedition/focus-new-decision";
import { formatLocationLabel } from "../../tabletop/phase/adapt-quest-meta-from-game";
import {
  ExpeditionLedger,
  ExplorationStock,
  publicSite,
  RouteOptions,
} from "../expedition/exploration-overview";
import { sceneArt } from "../../card-art/campaign-art";
import type { CSSProperties } from "react";
import "./exploration.css";
import { ScoutingNavigationButtons } from "../expedition/scouting-shared-blocks";
import { useState, useEffect, useRef } from "react";
import { readBasicQuest } from "../../../../../packages/data/src/shared/quests/basic-quests";
import {
  cachedPrintExplorationUrl,
  lookupRoomCardArt,
  lookupRoomTokenArt,
} from "../../card-art/resolve-exploration-art";
import { ExplorationArtImage } from "../../card-art/exploration-art-image";
import { TabletopRasterImage } from "../../tabletop/tabletop-raster-image";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import { DungeonQuestMapFrame } from "../dungeon-map/dungeon-quest-map-frame";
import { roomKindLabels } from "../labels";
import { ScoutingPanel } from "../expedition/scouting-panel";
import type { DungeonViewProps } from "../view-props";
import {
  applyCommand,
  canLeaveDungeon,
  forwardDestinations,
  hasUnfinishedObjectiveHere,
  readCampPlan,
  readActiveStygianRoom,
  type PendingChoice,
} from "@ddbg/engine";

export function FormalDungeonExplorationView({
  game,
  dispatch: commit,
  events,
  commands,
  reset,
  pendingChoice: actualChoice,
}: DungeonViewProps & {
  readonly reset: (mode: import("@ddbg/engine").DungeonState["mode"]) => void;
  readonly pendingChoice: PendingChoice | null | undefined;
}) {
  const formalUi = useTabletopFormalUi();
  const d = game.dungeon!;
  const [routeFocus, setRouteFocus] = useState<{ choice: PendingChoice; id: string }>();
  const [routes, setRoutes] = useState<{ source: typeof game; choice: PendingChoice }>();
  const preview = routes?.source === game && !actualChoice ? routes.choice : undefined;
  const pendingChoice = actualChoice ?? preview;
  function previewRoutes(id?: string) {
    const choice = applyCommand(game, { type: "beginDungeonExploration" }).state.dungeon?.pending;
    if (!choice?.id.startsWith("dungeon-route:")) return false;
    setRoutes({ source: game, choice });
    if (id) setRouteFocus({ choice, id });
    return true;
  }
  const dispatch: DungeonViewProps["dispatch"] = (command, follow) => {
    if (command.type === "beginDungeonExploration" && !follow && !actualChoice) {
      if (previewRoutes()) return;
    }
    if (preview && command.type === "resolveChoice" && command.choiceId === preview.id) {
      setRoutes(undefined);
      commit(
        { type: "beginDungeonExploration" },
        { nextChoice: preview.id, optionId: command.optionId },
      );
      return;
    }
    commit(command, follow);
  };
  useEffect(() => {
    if (!preview) return;
    const cancel = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !e.repeat &&
        !e.isComposing &&
        !document.querySelector(
          'dialog:modal,.tt-root--detail-open,.tt-log__panel,[data-testid="card-inspect-modal"]',
        )
      ) {
        e.preventDefault();
        setRoutes(undefined);
      }
    };
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [preview]);
  const quest = readBasicQuest(d.questDistribution);
  const region = d.darkest
    ? "darkest"
    : (d.bossExpeditionRegion ?? quest?.expeditionRegion ?? "ruins");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => setSelectedNodeId(null), [d.position]);
  const navigation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      (!pendingChoice || /^dungeon-(route|backtrack):/.test(pendingChoice.id)) &&
      navigation.current?.querySelector("button:enabled")
    )
      focusNewDecision(navigation.current);
  }, [d.phase, pendingChoice, d.position, d.roomCards?.active?.cardId, d.monsterPool?.active]);
  const currentRoom = d.rooms.find((r) => r.id === d.position);
  const activeRoomCardId = d.roomCards?.active?.cardId;
  const activeCard = d.roomCards?.cards.find((c) => c.id === activeRoomCardId);
  const deployed = d.darkest ? d.darkest.ordinaryDeployment : d.monsterPool?.active;
  const roomArt = activeRoomCardId
    ? lookupRoomCardArt(readActiveStygianRoom(d)?.id ?? activeRoomCardId)
    : undefined;
  const roomSrc = roomArt ? cachedPrintExplorationUrl(roomArt) : undefined;
  const positionToken =
    currentRoom && currentRoom.revealed && !currentRoom.cleared
      ? lookupRoomTokenArt(currentRoom.kind)
      : undefined;

  const selectedRoom = d.rooms.find((room) => room.id === selectedNodeId && room.revealed);
  const route =
    pendingChoice && /^dungeon-(route|backtrack):/.test(pendingChoice.id) ? pendingChoice : null;
  const destinations =
    route?.options.map((o) => o.id).filter((id) => d.layout.nodes.some((n) => n.id === id)) ?? [];
  const offered =
    d.phase === "ready" && !pendingChoice && !hasUnfinishedObjectiveHere(d)
      ? forwardDestinations(d).filter(
          (id) => !d.rooms.some((room) => room.id === id && room.revealed),
        )
      : [];
  const target =
    route && routeFocus?.choice === route && destinations.includes(routeFocus.id)
      ? routeFocus.id
      : destinations.length === 1
        ? destinations[0]!
        : null;
  const onSelectNode = (nodeId: string) => {
    if (offered.includes(nodeId)) {
      setSelectedNodeId(null);
      if (!previewRoutes(nodeId)) commit({ type: "beginDungeonExploration" });
      return;
    }
    if (route && destinations.includes(nodeId)) {
      setSelectedNodeId(null);
      setRouteFocus({ choice: route, id: nodeId });
      return;
    }
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
    formalUi?.selectRoomNode(nodeId);
  };

  const allocating = pendingChoice?.id.startsWith("dungeon-rest:") && !!readCampPlan(d)?.mode;
  const briefing =
    d.phase === "awaitingRoom" &&
    !!activeCard &&
    !activeCard.boss &&
    !!d.roomCards?.active?.tileId &&
    !pendingChoice;
  const [reviewMap, setReviewMap] = useState<typeof d.roomCards>();
  const showBoard = briefing && reviewMap !== d.roomCards;
  const showQuestMap =
    !d.hamlet && !d.hamletReturn && d.phase !== "exited" && d.phase !== "awaitingProvisions";
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const gear = !!d.trinkets?.incoming && pendingChoice?.id.startsWith("dungeon-trinket:");
  const leaving = pendingChoice?.id.startsWith("dungeon-exit:");
  const curio = d.curio?.active;
  const rolling = d.exploration?.rolls?.some((r) => !r.resolved);
  const layout = !showQuestMap
    ? undefined
    : allocating
      ? "camp"
      : briefing
        ? "briefing"
        : leaving
          ? "exit"
          : gear
            ? "gear"
            : curio
              ? "curio"
              : rolling
                ? "rolls"
                : undefined;
  const staged = layout === "rolls" || layout === "curio";
  const showMapStage = showQuestMap && !allocating && !staged && !gear;

  return (
    <div
      className={["tt-formal-exploration", showQuestMap ? "" : "tt-formal-exploration--hub"]
        .filter(Boolean)
        .join(" ")}
      style={
        {
          "--corridor-scene": sceneArt(
            "corridor" + (region === "darkestDungeon" ? "darkest" : region),
          ),
        } as CSSProperties
      }
      data-layout={layout}
      data-testid={showQuestMap ? "formal-dungeon-exploration" : "formal-dungeon-phase-center"}
    >
      {staged && (
        <section className="journey-stage" aria-label={curio ? "当前奇物" : "探索骰与补给"}>
          <RouteReview game={game} />
          <div className="stage-content" ref={setStage} />
          <ExplorationStock d={d} active={focusedRoll(d, pendingChoice)?.face} />
        </section>
      )}
      {showMapStage && (
        <div className="tt-formal-exploration__map-stage" aria-label="地牢地图与当前房间">
          {briefing && (
            <header className="briefing-heading">
              <h2>
                房间 {d.position} · {showBoard ? "战斗板块" : "探索地图"}
              </h2>
              <button
                type="button"
                onClick={() => setReviewMap(showBoard ? d.roomCards : undefined)}
              >
                {showBoard ? "查看探索地图" : "返回部署图"}
              </button>
            </header>
          )}
          {showBoard ? (
            <>
              <DeploymentMap game={game} />
              <footer className="deployment-key">
                <span>起点 · 英雄</span>
                <span>敌 · 守卫编号</span>
                <span>! 特殊区域</span>
                <button
                  type="button"
                  data-testid="tabletop-current-room-card"
                  onClick={() => formalUi?.selectRoomCard(activeCard.id)}
                >
                  {roomSrc && (
                    <TabletopRasterImage
                      key={roomSrc}
                      src={roomSrc}
                      label={roomArt?.name ?? activeCard.name}
                      assetType="room"
                      className="briefing-card"
                    />
                  )}
                  当前房间卡
                </button>
              </footer>
            </>
          ) : (
            <>
              <header className="map-heading">
                <h2>
                  <span className="region-label">{formatLocationLabel(region)}</span>{" "}
                  {quest?.name ?? "地牢探索"}
                </h2>
                <span className="map-key">
                  队伍位于 {d.position}{" "}
                  {target
                    ? " · 已选 " + target
                    : destinations.length || offered.length
                      ? " · 青线可选"
                      : null}
                  {d.exploration?.from === d.position && <b> → {d.exploration.to}（未抵达）</b>}
                </span>
              </header>
              <div className="tt-formal-exploration__map-slab tabletop-board-slab">
                <DungeonQuestMapFrame
                  game={game}
                  map={d.layout}
                  preview={false}
                  destinations={destinations}
                  offered={offered}
                  selectedRoomNodeId={target ?? selectedNodeId}
                  onSelectRoomNode={onSelectNode}
                />
                {activeRoomCardId && (
                  <button
                    type="button"
                    className="tt-formal-exploration__room-pick"
                    data-testid="tabletop-current-room-card"
                    onClick={() => formalUi?.selectRoomCard(activeRoomCardId)}
                  >
                    {roomSrc ? (
                      <TabletopRasterImage
                        src={roomSrc}
                        label={roomArt?.name ?? activeRoomCardId}
                        assetType="room"
                        className="tt-formal-exploration__room-img"
                      />
                    ) : positionToken ? (
                      <ExplorationArtImage
                        entry={positionToken}
                        alt={currentRoom ? roomKindLabels[currentRoom.kind] : "房间代币"}
                        className="tt-formal-exploration__room-token"
                        testId="tabletop-position-room-token"
                      />
                    ) : (
                      <span
                        className="tt-formal-exploration__room-back"
                        data-testid="tabletop-room-token-back"
                      >
                        {currentRoom?.revealed ? roomKindLabels[currentRoom.kind] : "背面"}
                      </span>
                    )}
                    <span className="tt-formal-exploration__room-label">当前房间卡</span>
                  </button>
                )}
              </div>
              <div className="map-legend" aria-label="房间状态图例">
                <span>未知</span>
                <span>侦察或揭示</span>
                <span>已到访</span>
                <span>已清理</span>
              </div>
            </>
          )}{" "}
        </div>
      )}

      <section
        key={showQuestMap ? d.phase + (d.monsterPool?.active ? "-deployed" : "") : "hub"}
        className="tt-formal-exploration__actions"
        aria-label="探索行动"
        data-testid="formal-dungeon-actions"
      >
        {showMapStage && !showBoard && quest && !leaving && (
          <ExpeditionLedger game={game} openQuest={() => formalUi?.selectQuest?.(quest.id)} />
        )}
        {showMapStage &&
          !showBoard &&
          (route ? (
            <p className="map-selection">
              {target
                ? "已选 " + d.position + " → " + target + " · 确认后出发"
                : "点击地图或下方路线预览"}
            </p>
          ) : (
            selectedRoom && (
              <p className="map-selection" aria-live="polite">
                {selectedRoom.id} · {publicSite(d, selectedRoom.id).label} ·{" "}
                {publicSite(d, selectedRoom.id).hint} · 相邻
                {d.layout.edges
                  .flatMap(([a, b]) =>
                    a === selectedRoom.id ? [b] : b === selectedRoom.id ? [a] : [],
                  )
                  .join("、")}
              </p>
            )
          ))}
        <ExplorationStage.Provider value={staged ? stage : null}>
          <ScoutingPanel
            navigation={
              <div
                className="map-actions"
                ref={navigation}
                tabIndex={-1}
                role="group"
                aria-label="地图行动"
              >
                {route && (
                  <div className="route-picker" data-testid="dungeon-pending-choice">
                    <p>{route.prompt}</p>
                    <RouteOptions
                      d={d}
                      choice={route}
                      preview={{ selected: target, select: onSelectNode }}
                      choose={(optionId) =>
                        dispatch({ type: "resolveChoice", choiceId: route.id, optionId })
                      }
                    />
                    {target && (
                      <button
                        type="button"
                        className="map-primary"
                        onClick={() =>
                          dispatch({ type: "resolveChoice", choiceId: route.id, optionId: target })
                        }
                      >
                        {route.id.startsWith("dungeon-backtrack:") ? "确认返回 " : "确认前往 "}
                        {target}
                      </button>
                    )}
                    {preview && (
                      <button className="cancel-preview" onClick={() => setRoutes(undefined)}>
                        返回探索 · Esc
                      </button>
                    )}
                  </div>
                )}
                {d.phase === "ready" && !pendingChoice && (
                  <ScoutingNavigationButtons
                    game={game}
                    questId={quest?.id}
                    pendingChoice={pendingChoice}
                    dispatch={dispatch}
                  />
                )}
                {activeCard &&
                  !activeCard.boss &&
                  d.roomCards?.active?.tileId &&
                  !pendingChoice &&
                  d.phase === "awaitingRoom" &&
                  (deployed ? (
                    <div className="deployment-controls">
                      {!d.darkest && (
                        <button
                          className="map-primary"
                          onClick={() => dispatch({ type: "startDungeonBattle" }, "enterBattle")}
                        >
                          直接开战
                        </button>
                      )}
                      <button
                        className={d.darkest ? "map-primary" : undefined}
                        onClick={() => dispatch({ type: "startDungeonBattle" })}
                      >
                        查看战场部署
                      </button>
                    </div>
                  ) : (
                    <button
                      className="map-primary"
                      onClick={() => dispatch({ type: "prepareDungeonMonsters" })}
                    >
                      {d.darkest ? "布置房间怪物" : "抽取怪物并记录部署"}
                    </button>
                  ))}

                {d.phase === "awaitingHazards" && !pendingChoice && !d.exploration?.rolls && (
                  <>
                    <button
                      className="map-primary"
                      onClick={() => dispatch({ type: "rollDungeonExploration" })}
                    >
                      掷探索骰并开始结算{" "}
                    </button>
                    {canLeaveDungeon(game) && (
                      <button
                        className="leave-dungeon"
                        onClick={() => dispatch({ type: "leaveDungeon" })}
                      >
                        离开地牢
                      </button>
                    )}
                  </>
                )}
              </div>
            }
            game={game}
            dispatch={dispatch}
            events={events}
            commands={commands}
            formal
            reset={reset}
            pendingChoice={pendingChoice}
            layout="tabletop"
          />
        </ExplorationStage.Provider>
      </section>
    </div>
  );
}
