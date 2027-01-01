import {
  add,
  clearance,
  distance,
  mix,
  normal,
  unit,
  type Anchor,
  type Point,
} from "./arrow-geometry";

// 尺寸以 600px 棋盘为基准。时间单位为毫秒；所有参数都只用于演出。
export const diceStyle = {
  size: 50,
  major: 57,
  group: 41,
  padding: 7,
  launch: 70,
  flight: 350,
  hops: [170, 100] as const,
  heights: [1, 0.3, 0.1],
  roll: 185,
  hold: 365,
  fade: 150,
  lift: 60,
  fast: 0.35,
  shadow: { offset: 4, blur: 3, alpha: 0.61 },
};
export const motionEnd =
  diceStyle.launch + diceStyle.flight + diceStyle.hops[0] + diceStyle.hops[1] + diceStyle.roll;
export const duration = motionEnd + diceStyle.hold + diceStyle.fade;
export type BoardSpace = {
  width: number;
  height: number;
  units: Map<string, Anchor>;
  obstacles: Anchor[];
};
export type Flight = { from: Point; to: Point; size: number; twist: number; curve: number };
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
const fit = (p: Point, m: number, field: BoardSpace) => ({
  x: clamp(p.x, m, field.width - m),
  y: clamp(p.y, m, field.height - m),
});

// 不读游戏 RNG。相同几何与视觉参数可在窗口变化时重新计算。
export function planFlights(
  field: BoardSpace,
  actorId: string,
  targets: string[],
  count: number,
  major: boolean,
  variation: number,
) {
  const { width, height, units, obstacles } = field;
  const center = { x: width / 2, y: height / 2 };
  const source = units.get(actorId);
  const group = targets.flatMap((id) => (id !== actorId && units.has(id) ? [units.get(id)!] : []));
  const goal = group.length
    ? group.reduce<Point>((sum, p) => add(sum, p, 1 / group.length), { x: 0, y: 0 })
    : center;
  const scale = clamp(Math.min(width, height) / 600, 0.62, 1.45);
  const size = scale * (count > 1 ? diceStyle.group : major ? diceStyle.major : diceStyle.size);
  const origin = source ?? { x: center.x, y: height * 0.8 };
  const d = distance(origin, goal);
  const angle = variation * Math.PI * 2;
  const dir = d > 1 ? unit(origin, goal) : { x: Math.cos(angle), y: Math.sin(angle) };
  const side = normal(dir);
  const range = source ? (group.length ? Math.max(0.55 * d, 1.85 * size) : 2.25 * size) : d;
  const placed: Flight[] = [];
  for (let i = 0; i < count; i++) {
    const twist = Math.sin(angle + i * 2.4);
    const ideal = add(
      add(origin, dir, range),
      side,
      (twist * 0.72 + (i - (count - 1) / 2) * 0.96) * size,
    );
    let best = Infinity,
      landing = center,
      diameter = size;
    for (const ratio of [1, 0.84, 0.7]) {
      const candidateSize = size * ratio;
      const r = candidateSize * 0.59 + diceStyle.padding * scale;
      const step = Math.max(8, size * 0.32);
      for (let x = r; x <= width - r; x += step)
        for (let y = r; y <= height - r; y += step) {
          const p = { x, y };
          const along = (x - origin.x) * dir.x + (y - origin.y) * dir.y;
          let score =
            distance(ideal, p) +
            Math.abs(along - range) * 0.45 +
            Math.max(0, size * 1.4 - along) * 1.7 +
            (1 - ratio) * size * 4;
          if (score >= best) continue;
          for (const obj of obstacles) score += Math.max(0, r - clearance(p, obj)) * 12;
          for (const other of placed)
            score += Math.max(0, r + other.size * 0.59 - distance(p, other.to)) * 40;
          if (score < best) {
            best = score;
            landing = p;
            diameter = candidateSize;
          }
        }
    }
    const release = add(origin, unit(origin, landing), source ? source.width * 0.53 : 0);
    placed.push({
      from: fit(add(release, side, twist * diameter * 0.18), diameter * 0.65, field),
      to: landing,
      size: diameter,
      twist,
      curve: twist * diameter * 0.33,
    });
  }
  return placed;
}

// 每次触地降低切向速度；最后一段滚动以零速度抵达指定落点。
export function pose(f: Flight, ms: number) {
  const t = Math.max(0, ms - diceStyle.launch);
  const times = [diceStyle.flight, ...diceStyle.hops, diceStyle.roll];
  let elapsed = t,
    travel = 0,
    lift = 0;
  const lengths = [0.62, 0.205, 0.115, 0.06];
  for (const [i, time] of times.entries()) {
    const u = Math.min(1, elapsed / time);
    travel += lengths[i]! * (i === 3 ? u * (2 - u) : u);
    if (u < 1) {
      lift = 4 * u * (1 - u) * (diceStyle.heights[i] ?? 0);
      break;
    }
    elapsed -= time;
  }
  const left = ms >= motionEnd ? 0 : 1 - travel;
  const p = add(
    mix(f.from, f.to, 1 - left),
    normal(unit(f.from, f.to)),
    4 * f.curve * left * (1 - left),
  );
  const wobble = left < 0.06 ? Math.sin((left / 0.06) * Math.PI) * 0.12 : 0;
  return {
    ...p,
    lift,
    a: left * (7 + f.twist * 3) + wobble,
    b: left * (f.twist > 0 ? 11 : -11) - wobble,
    yaw: f.twist * (0.23 + left * 5),
  };
}
