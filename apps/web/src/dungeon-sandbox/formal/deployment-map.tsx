import { revealedRoomAreas, type GameState } from "@ddbg/engine";
import { tacticalMap } from "../../battle/tactical-map";
import { TileWall } from "../../battle/tile-wall";
import { roomLayoutPreview } from "../../battle/resolve-battle-room-tile-id";
import { areaTerrain, terrainNotes } from "../../battle/terrain";
import { resolveRoomTileFaceUrl } from "../../card-art/resolve-print-room-tile-art";
import { TabletopRasterImage } from "../../tabletop/tabletop-raster-image";

// 只画已翻开的区域和已记录的守卫，不触发部署或预抽怪物。
export function DeploymentMap({ game }: { game: GameState }) {
  const d = game.dungeon!;
  const tile = d.roomCards?.active?.tileId;
  const layout = roomLayoutPreview(tile);
  const guards = d.darkest?.ordinaryDeployment ?? d.monsterPool?.active;
  const areas = revealedRoomAreas(d);
  const map = tacticalMap(areas, tile, []);
  const src = resolveRoomTileFaceUrl(map.room);
  if (!areas.length) return <p>暂时无法预览区域，请查看房间原卡。</p>;
  return (
    <section className="deployment-map" aria-label="战前部署图">
      <div className="deployment-tile">
        {src && (
          <TabletopRasterImage
            src={src}
            label="战斗房间"
            assetType="room_tile"
            className="deployment-art"
          />
        )}
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {map.edges.map((edge) => (
            <polyline
              key={edge.key}
              points={edge.line}
              strokeDasharray={edge.teleport ? "2 1" : undefined}
            />
          ))}
        </svg>
        <TileWall wall={map.wall} />
        {areas.map((a) => {
          const [x, y] = map.points.get(a.id)!;
          const start = layout?.starts.includes(a.id);
          const foes = guards?.monsters.flatMap((m, i) => (m.areaId === a.id ? [i + 1] : [])) ?? [];
          const notes = terrainNotes(areaTerrain(game, a));
          const special = !!notes.length || layout?.special.includes(a.id);
          return (
            <div
              key={a.id}
              className="deployment-zone"
              style={{ left: x + "%", top: y + "%" }}
              data-start={start}
              data-foes={!!foes.length}
              title={[a.id, "相邻 " + a.adjacent.join("、"), ...notes].join(" · ")}
            >
              <b>
                {a.id}
                {special && <em> !</em>}
              </b>
              {start && <span>起点</span>}
              {!!foes.length && <span>敌 {foes.join("、")}</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
