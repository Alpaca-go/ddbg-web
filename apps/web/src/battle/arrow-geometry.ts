import { arrowStyle as style } from "./arrow-themes";
import type { Zone } from "./zone-layout";
export type Point = { x: number; y: number };
export type Anchor = Zone & { round?: boolean };
export type Field = { width: number; height: number; scale: number; obstacles: Anchor[] };
export type Line = Point[];
export type Branch = { id: string; points: Line; preview: boolean };
export type Tree = { trunk: Line; branches: Branch[] };

export const add = (a: Point, b: Point, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
export const delta = (a: Point, b: Point) => ({ x: b.x - a.x, y: b.y - a.y });
export const mix = (a: Point, b: Point, t: number) => add(a, delta(a, b), t);
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const normal = (v: Point) => ({ x: -v.y, y: v.x });
export const unit = (a: Point, b: Point) => {
  const d = distance(a, b) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
};
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const sample = (fn: (t: number) => Point, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const quad = (a: Point, c: Point, b: Point) => sample((t) => mix(mix(a, c, t), mix(c, b, t), t));
export const cubic = (a: Point, c: Point, d: Point, b: Point) =>
  sample((t) => {
    const m = mix(c, d, t);
    return mix(mix(mix(a, c, t), m, t), mix(m, mix(d, b, t), t), t);
  });

// 重新按弧长均匀取样，动画、宽度和切线共用同一套坐标。
export function resample(line: Line, n = 44): Line {
  const lens = [0];
  for (let i = 1; i < line.length; i++) lens.push(lens[i - 1]! + distance(line[i - 1]!, line[i]!));
  let i = 1;
  return sample((t) => {
    const pos = t * lens.at(-1)!;
    while (i < line.length - 1 && lens[i]! < pos) i++;
    return mix(line[i - 1]!, line[i]!, (pos - lens[i - 1]!) / (lens[i]! - lens[i - 1]! || 1));
  }, n);
}
export function clearance(p: Point, a: Anchor) {
  if (a.round) return distance(p, a) - a.width / 2;
  const x = Math.abs(p.x - a.x) - a.width / 2,
    y = Math.abs(p.y - a.y) - a.height / 2;
  return Math.max(x, y);
}

function trim(line: Line, a: Anchor | undefined, b: Anchor | undefined, k: number) {
  const clip = (zone: Anchor, gap: number) => {
    let i = 1;
    while (i < line.length && clearance(line[i]!, zone) < gap) i++;
    if (i === line.length) return false;
    const x = line[i - 1]!,
      y = line[i]!,
      lo = clearance(x, zone);
    line.splice(0, i, mix(x, y, (gap - lo) / (clearance(y, zone) - lo || 1)));
    return true;
  };
  if (a && !clip(a, style.sourceGap * k)) return;
  if (b) {
    line.reverse();
    if (!clip(b, style.targetGap * k)) return;
    line.reverse();
  }
  return line.length > 1 ? line : undefined;
}

function cost(line: Line, field: Field, a?: Anchor, b?: Anchor) {
  const { scale: k, obstacles, width, height } = field;
  let score = 0;
  for (let i = 0; i < line.length; i += 2) {
    const p = line[i]!;
    const border = Math.min(p.x, width - p.x, p.y, height - p.y) / k;
    if (border < 8) score += (8 - border) * 10;
    for (const obj of obstacles) {
      if (obj === a || obj === b) continue;
      const gap = clearance(p, obj) / k;
      const margin = i > line.length - 10 ? 9 : 5;
      if (gap < margin) score += (margin - gap) * (gap < 0 ? 6 : 1);
    }
  }
  return score / line.length;
}

export function bestArc(a: Anchor, b: Anchor, field: Field, cutStart = true, cutEnd = true) {
  const k = field.scale,
    d = distance(a, b);
  const n = normal(unit(a, b)),
    mid = mix(a, b, 0.5);
  const bend = Math.min(style.maxBend * k, Math.max(d * style.curvature, style.minBend * k));
  let best: Line | undefined,
    score = Infinity;
  // 紧贴的头像从侧面连，不能让尖端埋在相邻头像之间。
  const close = d < (a.width + b.width) / 2 + 25 * k;
  for (const m of [1, -1, 1.9, -1.9, 3, -3, 4.4, -4.4]) {
    const c = add(mid, n, m * (close ? Math.max(bend, 26 * k) : bend));
    const points = trim(quad(a, c, b), cutStart ? a : undefined, cutEnd ? b : undefined, k);
    if (!points) continue;
    const len = points.slice(1).reduce((v, p, i) => v + distance(points[i]!, p), 0);
    const value =
      cost(cutEnd ? points : points.slice(0, Math.ceil(points.length * 0.65)), field, a, b) +
      Math.abs(m) * 0.55 +
      Math.max(0, 29 - len / k) * 1.6;
    if (value < score) {
      best = points;
      score = value;
    }
  }
  // 相邻两侧均被占用时从外侧绕出，沿目标空闲的一侧切入。
  if (close && score > 2) {
    const u = unit(a, b);
    for (const sign of [-1, 1])
      for (const size of [1, 1.5, 2]) {
        const out = sign * 64 * k * size,
          reach = 43 * k * size;
        const p = add(add(a, u, -reach), n, out),
          q = add(add(b, u, reach), n, out);
        const arc = trim(cubic(a, p, q, b), a, b, k);
        if (!arc) continue;
        const penalty = cost(arc, field, a, b) + size * 2;
        if (penalty < score) {
          score = penalty;
          best = arc;
        }
      }
  }
  return best;
}

export function viaArc(knots: Point[], source: Anchor, target: Anchor, field: Field) {
  const k = field.scale;
  const line: Line = [];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1]!,
      b = knots[i]!,
      len = distance(a, b) / 3;
    const prev = knots[i - 2] ?? a,
      next = knots[i + 1] ?? b;
    const u = unit(prev, b),
      v = unit(a, next);
    const endControl = add(b, v, -len);
    let segment = cubic(a, add(a, u, len), endControl, b);
    // 只调节离开起点的切线，保留每一个途经点及连接处切线。
    if (i === 1) {
      let penalty = Infinity;
      for (const m of [0, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
        const c = add(add(a, u, len), normal(u), len * m);
        const option = cubic(a, c, endControl, b);
        const score = cost(option.slice(4, 31), field, source) + Math.abs(m);
        if (score < penalty) {
          segment = option;
          penalty = score;
        }
      }
    }
    line.push(...segment.slice(i === 1 ? 0 : 1));
  }
  return trim(line, source, target, k);
}

export type Destination = { id: string; zone: Anchor; preview: boolean };
export function targetTree(source: Anchor, targets: Destination[], field: Field): Tree | undefined {
  const first = targets[0];
  if (!first) return;
  if (targets.length === 1) {
    const points = bestArc(source, first.zone, field);
    if (!points) return;
    return {
      trunk: [],
      branches: [{ id: first.id, points: resample(points), preview: first.preview }],
    };
  }
  const k = field.scale;
  const center = targets.reduce<Point>((p, t) => add(p, t.zone, 1 / targets.length), {
    x: 0,
    y: 0,
  });
  const nearest = Math.min(...targets.map((t) => distance(source, t.zone) - t.zone.width / 2));
  const axis = unit(source, center);
  const opposed =
    distance(source, center) < source.width ||
    targets.some((t) => dot(axis, unit(source, t.zone)) < 0.12);
  const virtual = { ...center, width: first.zone.width, height: first.zone.height, round: true };
  const route = bestArc(source, virtual, field, true, false);
  const trunkPath = route && trim(route, undefined, virtual, k);
  const spine = trunkPath && resample(trunkPath, 60);
  let best: Tree | undefined,
    bestScore = Infinity;
  const fraction = nearest > 220 * k ? 0.57 : nearest < 90 * k ? 0.41 : 0.5;
  const sides = normal(unit(source, first.zone));
  const crowded = nearest < source.width / 2 + 20 * k;
  const candidates =
    opposed || crowded
      ? [1, -1].map((sign) => [
          add(source, sides, sign * (source.width / 2 + 3 * k)),
          add(source, sides, sign * (source.width / 2 + (crowded ? 8 : 12) * k)),
        ])
      : spine
        ? [fraction, fraction - 0.08, fraction + 0.07, 0.25, 0.12].map((t) =>
            spine.slice(0, Math.round(60 * t) + 1),
          )
        : [];
  for (const trunk of candidates) {
    const b = trunk.at(-1)!,
      v = unit(trunk.at(-2)!, b),
      n = normal(v);
    if (targets.some((t) => clearance(b, t.zone) < 6 * k)) continue;
    const sorted = targets
      .slice()
      .sort((a, c) => dot(delta(b, a.zone), n) - dot(delta(b, c.zone), n));
    const branches: Branch[] = [];
    let score =
      Math.abs(trunk.length - 1 - fraction * 60) * 0.27 +
      cost(trunk, field, source) +
      Math.max(0, distance(source, b) - nearest) * 10;
    for (const [i, t] of sorted.entries()) {
      const d = distance(b, t.zone),
        u = unit(b, t.zone);
      const spread = (i / (sorted.length - 1) - 0.5) * 2;
      let selected: Line | undefined,
        penalty = Infinity;
      for (const f of [0.09, 0.18, 0, 0.3, 0.48, 0.68, 0.94, 1.12, 1.48, 1.85]) {
        const c1 = add(b, v, d * (opposed || crowded ? 0.12 : 0.25));
        // 共线目标可能互相挡住。让远端分支从外侧折入，绕过近端头像及编号。
        const reach = f > 0.94 ? 0.55 : -0.34;
        const c2 = add(add(t.zone, u, reach * d), normal(u), spread * d * f);
        const arm = trim(cubic(b, c1, c2, t.zone), undefined, t.zone, k);
        if (!arm) continue;
        const value =
          cost(arm, field, undefined, t.zone) +
          Math.abs(0.09 - f) * 5 +
          Math.max(0, 30 - distance(b, arm.at(-1)!) / k);
        if (value < penalty) {
          selected = arm;
          penalty = value;
        }
      }
      // 目标近乎共线时，单个控制点不足以同时避开前排棋子和区域标签。
      if (penalty > 3 && Math.abs(spread) > 0.25) {
        for (const height of [55, 80, 106]) {
          const away = normal(u),
            h = height * k * Math.sign(spread);
          const apex = add(mix(b, t.zone, 0.58), away, h);
          const reach = Math.min(d * 0.56, 76 * k);
          const firstHalf = cubic(b, add(b, v, d * 0.2), add(apex, u, -d * 0.32), apex);
          const endControl = add(add(t.zone, u, reach), away, h * 0.42);
          const secondHalf = cubic(apex, add(apex, u, reach), endControl, t.zone);
          const arm = trim([...firstHalf, ...secondHalf.slice(1)], undefined, t.zone, k);
          if (!arm) continue;
          const value = cost(arm, field, undefined, t.zone) + 2 + height / 50;
          if (value < penalty) {
            selected = arm;
            penalty = value;
          }
        }
      }
      if (!selected) break;
      score += penalty;
      branches.push({ id: t.id, points: resample(selected), preview: t.preview });
    }
    if (branches.length === targets.length && score < bestScore) {
      best = { trunk: resample(trunk), branches };
      bestScore = score;
    }
  }
  return best;
}
