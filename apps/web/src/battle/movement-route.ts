import type { tacticalMap } from "./tactical-map";
import {
  distance,
  bestArc,
  resample,
  viaArc,
  type Anchor,
  type Field,
  type Point,
} from "./arrow-geometry";
export type MovementEdge = ReturnType<typeof tacticalMap>["edges"][number];

// 不作寻路。只拼接选路器给出的有序区域和房间印刷绕行点。
export function movementRoute(
  field: Field,
  zones: Map<string, Anchor>,
  edges: MovementEdge[],
  path: readonly string[],
  source: Anchor,
) {
  const target = zones.get(path.at(-1)!);
  if (!target || path.length < 2) return;
  const knots: Point[] = [source];
  const keys: string[] = [];
  const teleports: boolean[] = [];
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1]!,
      to = path[i]!,
      zone = zones.get(to);
    const edge = edges.find(
      (e) => (e.from === from && e.to === to) || (e.from === to && e.to === from),
    );
    if (!zone || !edge) return;
    const via = edge.via.map(([x, y]) => ({
      x: (field.width * x) / 100,
      y: (field.height * y) / 100,
    }));
    if (edge.from !== from) via.reverse();
    knots.push(...via, zone);
    keys.push(edge.key);
    teleports.push(edge.teleport);
  }
  const points =
    knots.length === 2 ? bestArc(source, target, field) : viaArc(knots, source, target, field);
  if (!points) return;
  const line = resample(points, Math.max(44, knots.length * 20));
  // 虚线只覆盖传送段，保留它前后的普通通路。
  const dashes: [number, number][] = [];
  if (teleports.some(Boolean)) {
    let start = 0;
    for (const [i, teleport] of teleports.entries()) {
      const zone = zones.get(path[i + 1]!)!;
      let end = line.length - 1;
      if (i !== teleports.length - 1) {
        end = Math.min(start + 1, line.length - 1);
        while (end + 1 < line.length && distance(line[end + 1]!, zone) < distance(line[end]!, zone))
          end++;
      }
      if (teleport) dashes.push([start, end]);
      start = end;
    }
  }
  return { keys, teleports, knots, points: line, dashes };
}
