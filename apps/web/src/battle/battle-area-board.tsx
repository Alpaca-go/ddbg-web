import { AreaEffects } from "./area-effects";
import type { BattleState, PendingChoice } from "@ddbg/engine";
import { TacticalBoard, type BoardInput } from "./tactical-board";
import { BattleAreaCell } from "../card-art/battle/battle-area-tile";
import { BattleRoomTileBoard } from "../card-art/battle/battle-room-tile-board";
import { BattleStanceTrack } from "./battle-stance-track";

export function BattleAreaBoard({
  battle,
  tileName,
  roomTileId,
  formal,
  actorId,
  actorAreaId,
  pending,
  pendingArea,
  input,
  collectorLootPending,
  entityName,
  onSelectEntity,
}: {
  readonly battle: BattleState;
  readonly tileName: string;
  readonly roomTileId: string | undefined;
  readonly formal: boolean;
  readonly actorId: string | undefined;
  readonly actorAreaId: string | undefined;
  readonly pending: PendingChoice | null | undefined;
  readonly input: BoardInput | undefined;
  readonly pendingArea: boolean;
  readonly collectorLootPending: boolean;
  readonly entityName: (id: string) => string;
  readonly onSelectEntity?: ((side: "hero" | "monster", entityId: string) => void) | undefined;
}) {
  if (formal && input)
    return (
      <TacticalBoard
        battle={battle}
        roomTileId={roomTileId}
        label={battle.roomName ?? tileName}
        actorId={actorId}
        input={input}
        entityName={entityName}
        inspect={onSelectEntity}
        renderEffects={(area) => (
          <AreaEffects
            compact
            area={area}
            battle={battle}
            collectorLootPending={collectorLootPending}
          />
        )}
      />
    );
  return (
    <section className="panel board" aria-label="区域板">
      <h2>
        {battle.roomName ?? tileName} <small>区域邻接视图</small>
      </h2>
      <p className="muted">移动请按各区域列出的连接判断相邻关系。</p>
      <BattleRoomTileBoard
        inspectable={formal}
        {...(roomTileId ? { roomTileId } : {})}
        tileLabel={battle.roomName ?? tileName}
      >
        {battle.areas.map((area) => {
          const occupants = battle.entities.filter((e) => !e.dead && e.areaId === area.id);
          const count = occupants.reduce(
            (sum, e) => sum + (e.side === "hero" ? 1 : e.stanceSlots!),
            0,
          );
          return (
            <BattleAreaCell
              key={area.id}
              areaId={area.id}
              active={actorAreaId === area.id}
              choice={!!pendingArea && !!pending?.options.some((option) => option.id === area.id)}
              testId={`area-${area.id}`}
            >
              <div className="area-heading">
                <strong>{area.id}</strong>
                <span>
                  {count}/{area.capacity} 格{area.elevation === "high" ? " · 高地" : ""}
                </span>
              </div>
              <p className="connections">连接：{area.adjacent.join(" · ") || "无"}</p>
              <AreaEffects
                area={area}
                battle={battle}
                collectorLootPending={collectorLootPending}
              />
              <ul>
                {occupants.map((e) => (
                  <li key={e.id} className={e.side}>
                    {entityName(e.id)}
                  </li>
                ))}
              </ul>
            </BattleAreaCell>
          );
        })}
      </BattleRoomTileBoard>
      <BattleStanceTrack battle={battle} entityName={entityName} actorId={actorId} />
    </section>
  );
}
