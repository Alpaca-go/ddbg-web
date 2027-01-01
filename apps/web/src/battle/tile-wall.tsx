import type { tacticalMap } from "./tactical-map";

export function TileWall({ wall }: { wall: ReturnType<typeof tacticalMap>["wall"] }) {
  if (!wall) return null;
  return (
    <span
      role="img"
      aria-label={wall.note}
      className="tile-wall"
      style={{ left: wall.x + "%", top: wall.y + "%" }}
    >
      黑墙
    </span>
  );
}
