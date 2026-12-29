import {
  ScoutingNavigationButtons,
  ScoutingRoomEntryActions,
} from "../expedition/scouting-shared-blocks";
import { useState } from "react";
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
import type { PendingChoice } from "@ddbg/engine";

export function FormalDungeonExplorationView({
  game,
  dispatch,
  events,
  commands,
  reset,
  pendingChoice,
}: DungeonViewProps & {
  readonly reset: (mode: import("@ddbg/engine").DungeonState["mode"]) => void;
  readonly pendingChoice: PendingChoice | null | undefined;
}) {
  const formalUi = useTabletopFormalUi();
  const d = game.dungeon!;
  const quest = readBasicQuest(d.questDistribution);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const currentRoom = d.rooms.find((r) => r.id === d.position);
  const activeRoomCardId = d.roomCards?.active?.cardId;
  const roomArt = activeRoomCardId ? lookupRoomCardArt(activeRoomCardId) : undefined;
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
  const onSelectNode = (nodeId: string) => {
    if (route && destinations.includes(nodeId)) {
      setSelectedNodeId(null);
      dispatch({ type: "resolveChoice", choiceId: route.id, optionId: nodeId });
      return;
    }
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
    formalUi?.selectRoomNode(nodeId);
  };

  const showQuestMap =
    !d.hamlet && !d.hamletReturn && d.phase !== "exited" && d.phase !== "awaitingProvisions";

  return (
    <div
      className={["tt-formal-exploration", showQuestMap ? "" : "tt-formal-exploration--hub"]
        .filter(Boolean)
        .join(" ")}
      data-testid={showQuestMap ? "formal-dungeon-exploration" : "formal-dungeon-phase-center"}
    >
      {showQuestMap && (
        <div className="tt-formal-exploration__map-stage" aria-label="地牢地图与当前房间">
          <header className="map-heading">
            <h2>{quest?.name ?? "地牢探索"}</h2>
            <span className="map-key">
              队伍位于 {d.position} {destinations.length > 0 && " · 绿线可选"}
            </span>
          </header>
          <div className="tt-formal-exploration__map-slab tabletop-board-slab">
            <DungeonQuestMapFrame
              game={game}
              map={d.layout}
              preview={false}
              destinations={destinations}
              selectedRoomNodeId={selectedNodeId}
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
          {route ? (
            <p className="map-selection">
              点选亮框目的地 · {route.prompt}
              {destinations.map((id) => {
                const room = d.rooms.find((r) => r.id === id);
                return room?.revealed && !room.cleared ? (
                  <strong key={id}>
                    {id} ·{" "}
                    {d.darkest && room.kind === "empty" ? "挖掘点" : roomKindLabels[room.kind]}
                  </strong>
                ) : null;
              })}
            </p>
          ) : (
            selectedRoom && (
              <p className="map-selection" aria-live="polite">
                房间 {selectedRoom.id} ·{" "}
                {selectedRoom.cleared ? "已清理" : roomKindLabels[selectedRoom.kind]} · 相连节点{" "}
                {d.layout.edges
                  .flatMap(([a, b]) =>
                    a === selectedRoom.id ? [b] : b === selectedRoom.id ? [a] : [],
                  )
                  .join("、")}
              </p>
            )
          )}
          <div className="map-actions" aria-label="地图行动">
            {d.phase === "ready" && !pendingChoice && (
              <ScoutingNavigationButtons
                game={game}
                questId={quest?.id}
                pendingChoice={pendingChoice}
                dispatch={dispatch}
              />
            )}
            <ScoutingRoomEntryActions
              d={d}
              currentRoom={currentRoom}
              pendingChoice={pendingChoice}
              dispatch={dispatch}
            />
            {d.phase === "awaitingHazards" && !pendingChoice && !d.exploration?.rolls && (
              <button onClick={() => dispatch({ type: "rollDungeonExploration" })}>
                掷探索骰并开始结算
              </button>
            )}
          </div>
        </div>
      )}

      <section
        key={showQuestMap ? d.phase + (d.monsterPool?.active ? "-deployed" : "") : "hub"}
        className="tt-formal-exploration__actions"
        aria-label="探索行动"
        data-testid="formal-dungeon-actions"
      >
        <ScoutingPanel
          game={game}
          dispatch={dispatch}
          events={events}
          commands={commands}
          formal
          reset={reset}
          pendingChoice={pendingChoice}
          layout="tabletop"
        />
      </section>
    </div>
  );
}
