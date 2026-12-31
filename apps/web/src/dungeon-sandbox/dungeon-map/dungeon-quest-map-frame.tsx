import { publicSite } from "../expedition/exploration-overview";
import { ExplorationArtImage } from "../../card-art/exploration-art-image";
import { lookupQuestMapArt, lookupRoomTokenArt } from "../../card-art/resolve-exploration-art";
import { resolveQuestMapEdgeCorridor } from "@ddbg/engine";
import { roomKindLabels } from "../labels";
import type { GameState } from "@ddbg/engine";
import type { DungeonLayout } from "../../../../../packages/data/src/shared/quests/dungeon-layout";

export function DungeonQuestMapFrame({
  game,
  map,
  preview,
  onSelectRoomNode,
  selectedRoomNodeId,
  destinations = [],
  offered = [],
}: {
  readonly game: GameState;
  readonly map: DungeonLayout;
  readonly preview: boolean;
  readonly onSelectRoomNode?: (roomNodeId: string) => void;
  readonly destinations?: readonly string[];
  readonly offered?: readonly string[];
  readonly selectedRoomNodeId?: string | null;
}) {
  const d = game.dungeon!;
  const questMapArt = lookupQuestMapArt(map.id);
  const planned = !preview && d.exploration?.from === d.position ? d.exploration.to : undefined;

  return (
    <div className="quest-map-frame" data-testid="quest-map-frame">
      {questMapArt && (
        <ExplorationArtImage
          entry={questMapArt}
          alt={`QuestMap FRONT p${questMapArt.page}`}
          className="quest-map-frame__art"
          testId={`quest-map-art-p${questMapArt.page}`}
        />
      )}
      <svg
        viewBox="0 0 100 92"
        role={onSelectRoomNode ? "group" : "img"}
        aria-label={`QuestMap 标注`}
        className="quest-map-frame__svg"
      >
        {map.edges.map(([a, b]) => {
          const from = map.nodes.find((n) => n.id === a)!;
          const to = map.nodes.find((n) => n.id === b)!;
          const corridorBinding = preview ? undefined : resolveQuestMapEdgeCorridor(map.id, a, b);
          return (
            <line
              key={`${a}-${b}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className={
                (a === d.position && destinations.includes(b)) ||
                (b === d.position && destinations.includes(a))
                  ? "route-edge"
                  : undefined
              }
              data-offered={
                (a === d.position && offered.includes(b)) ||
                (b === d.position && offered.includes(a)) ||
                undefined
              }
              stroke="#827d72"
              strokeWidth="0.7"
              data-planned={
                (a === d.position && b === planned) || (b === d.position && a === planned)
              }
              data-travelled={
                !preview &&
                d.traversedCorridors?.some(([u, v]) => (a === u && b === v) || (a === v && b === u))
              }
              data-corridor-binding={corridorBinding?.status}
              data-corridor-tile-id={corridorBinding?.corridorTileId ?? undefined}
            />
          );
        })}
        {map.nodes.map((n) => {
          const room = preview ? undefined : d.rooms.find((r) => r.id === n.id);
          const tokenArt =
            room?.revealed && !room.cleared ? lookupRoomTokenArt(room.kind) : undefined;
          const site = preview ? undefined : publicSite(d, n.id);
          const isPartyHere = !preview && d.position === n.id;
          const destination = destinations.includes(n.id);
          const canPreview = offered.includes(n.id);
          const selectable =
            canPreview ||
            destination ||
            Boolean(onSelectRoomNode && room?.revealed && n.kind !== "dot" && n.kind !== "start");
          return (
            <g
              key={n.id}
              aria-label={
                destination || canPreview
                  ? "查看前往 " + n.id + " 的可选路线"
                  : selectable
                    ? "查看房间 " + n.id
                    : undefined
              }
              data-visibility={site?.state}
              data-party={isPartyHere}
              data-planned={planned === n.id}
              aria-description={
                site
                  ? (planned === n.id ? "已选目的地 · " : "") + site.label + " · " + site.hint
                  : undefined
              }
              data-site={room?.revealed ? (room.cleared ? "cleared" : room.kind) : undefined}
              aria-pressed={destination ? selectedRoomNodeId === n.id : undefined}
              data-route={destination}
              data-offered={canPreview || undefined}
              data-testid={`dungeon-node-${n.id}`}
              className={[
                selectable ? "dungeon-node--pick" : "",
                destination ? "route-node" : "",
                selectedRoomNodeId === n.id ? "dungeon-node--selected" : "",
              ].join(" ")}
              onClick={
                selectable
                  ? (event) => {
                      // 同一次双击不能把刚打开的路线预览直接提交。
                      if (event.detail <= 1) onSelectRoomNode?.(n.id);
                    }
                  : undefined
              }
              onKeyDown={
                selectable
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (!e.repeat) onSelectRoomNode?.(n.id);
                      }
                    }
                  : undefined
              }
              role={selectable ? "button" : undefined}
              tabIndex={selectable ? 0 : undefined}
            >
              {planned === n.id && (
                <rect
                  x={n.x - 7.1}
                  y={n.y - 7.1}
                  width="14.2"
                  height="14.2"
                  rx="1.6"
                  className="route-destination"
                  fill="none"
                >
                  <title>{`已选目的地 ${n.id} · 队伍尚未抵达`}</title>
                </rect>
              )}
              {isPartyHere && (
                <rect
                  x={n.x - 7.2}
                  y={n.y - 7.2}
                  width="14.4"
                  height="14.4"
                  rx="1.8"
                  className="party-outline"
                />
              )}
              {tokenArt && (
                <foreignObject x={n.x - 5} y={n.y - 5} width="10" height="10">
                  <ExplorationArtImage
                    entry={tokenArt}
                    alt={roomKindLabels[room!.kind]}
                    className="dungeon-node-token"
                    testId={`dungeon-token-${n.id}`}
                  />
                </foreignObject>
              )}
              {!tokenArt && room && !room.revealed && (
                <rect
                  x={n.x - 4.5}
                  y={n.y - 4.5}
                  width="9"
                  height="9"
                  rx="1"
                  className="dungeon-node-token-back"
                  data-testid={`dungeon-token-back-${n.id}`}
                />
              )}
              <rect
                x={n.x - 6}
                y={n.y - 6}
                width="12"
                height="12"
                rx="1"
                fill={tokenArt ? "rgba(32, 37, 35, 0.35)" : isPartyHere ? "#735629" : "#202523"}
                stroke={isPartyHere || selectedRoomNodeId === n.id ? "#c9a227" : "#827d72"}
                strokeWidth={isPartyHere || selectedRoomNodeId === n.id ? "0.9" : "0.5"}
              />
              {!isPartyHere && room?.revealed && room.cleared && (
                <path
                  stroke="#abcfb7"
                  fill="none"
                  strokeWidth=".7"
                  transform={`translate(${n.x + 4},${n.y - 4})`}
                  d="M-1.5,0 L-.3,1.2 L1.6,-1.2"
                />
              )}
              {isPartyHere && (
                <g
                  transform={`translate(${n.x},${Math.max(4, n.y - 7)})`}
                  data-testid="tabletop-party-token"
                  aria-hidden="true"
                >
                  <path
                    className="dungeon-party-marker"
                    d="M-2.7,-3 L2.7,-3 L2.7,1 L0,3.4 L-2.7,1 Z"
                  />
                  <path fill="#ffdc8b" d="M0,-2 L1.3,0 L0,1.7 L-1.3,0 Z" />
                </g>
              )}
              <text x={n.x} y={n.y - 1} textAnchor="middle" fill="#f5e7ce" fontSize="3.5">
                {n.id}
                {isPartyHere && <title>队伍所在房间</title>}
              </text>
              <text
                x={n.x}
                y={n.y + 3.5}
                textAnchor="middle"
                fill="#f5e7ce"
                fontSize={room?.revealed && room.cleared ? 2.6 : 2.8}
              >
                {room
                  ? site?.label
                  : n.kind === "dot"
                    ? "灰点"
                    : n.kind === "unresolved" ||
                        map.unresolvedMarkers?.some((m) => m.nodeId === n.id)
                      ? "待确认"
                      : n.kind === "start"
                        ? "起点"
                        : n.slotKind === "boss"
                          ? "Boss 位"
                          : n.slotKind
                            ? roomKindLabels[n.slotKind]
                            : "房间槽"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
