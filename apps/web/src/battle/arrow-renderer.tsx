import { useId } from "react";
import { add, distance, normal, unit, type Line, type Point } from "./arrow-geometry";
import { arrowStyle as style, arrowThemes, type Theme } from "./arrow-themes";
import type { Frame } from "./arrow-animation";

const xy = (p: Point) => p.x.toFixed(2) + " " + p.y.toFixed(2);
const path = (points: Line) => "M" + points.map(xy).join("L");
const band = (a: Line, b: Line) => path(a) + "L" + b.slice().reverse().map(xy).join("L") + "Z";

// 箭尖位于局部原点。统一造型只做等比缩放，控制点按朝上矛头转向右侧绘制。
export function SpearHead({ theme, gradient }: { theme: Theme; gradient: string }) {
  const c = arrowThemes[theme];
  return (
    <>
      <path
        fill={`url(#${gradient})`}
        stroke={c.ink}
        strokeWidth="1.45"
        strokeLinejoin="round"
        d="M0 0 Q-10 -3 -18.6 -10.8 C-15.2 -3.5 -19 -2.9 -28 -4.5 L-22.2 0 L-28 4.5 C-19 2.9 -15.2 3.5 -18.6 10.8 Q-10 3 0 0Z"
      />
      <path fill={c.light} d="M-1.5 0 Q-11 -3.8 -17 -9 L-13 -3 -9 0Z" />
      <path fill={c.dark} d="M-1.5 0 Q-11 3.8 -17 9 L-13 3 -9 0Z M-17 1 Q-17 4 -25 3.5 L-21.4 1Z" />
      <path
        fill={c.shine}
        d="M-1.2 0 Q-8 -2.4 -16.6 -8.5 Q-9 -1.6 -1.2 0 M-18 -2.5 L-25 -3.5 -21 -1Z"
      />
      <path
        fill={c.ink}
        d="M-6 0 Q-13 -.45 -14.7 -6 Q-15.5 -1 -21.6 0 Q-15.5 1 -14.7 6 Q-13 .45 -6 0Z"
      />
      <path
        fill={c.light}
        d="M-10 0 Q-13.5 -.55 -14.7 -3 Q-15.5 -.8 -18.4 0 Q-15.5 .8 -14.7 3 Q-13.5 .55 -10 0"
      />
      <path fill={c.shine} d="M-10 0 L-14.7 -2.8 -17.5 0Z" />
    </>
  );
}

function ribbon(points: Line, k: number, branch: boolean, stem: boolean) {
  const end = points.at(-1)!,
    v = unit(points.at(-2)!, end);
  let len = 0;
  for (let i = 1; i < points.length; i++) len += distance(points[i - 1]!, points[i]!);
  const head = Math.min((k * style.head) / 28, len / 31);
  const stop = stem ? 0 : head * 16;
  const body = points.filter((_, i) => i === 0 || (i / (points.length - 1)) * len < len - stop);
  body.push(add(end, v, -stop));
  const side = (factor: number) =>
    body.map((p, i) => {
      const tangent = unit(body[Math.max(0, i - 1)]!, body[Math.min(i + 1, body.length - 1)]!);
      const t = i / (body.length - 1);
      const width = branch
        ? style.trunk + (style.branch - style.trunk) * t
        : style.tail + ((stem ? style.trunk : style.shaft) - style.tail) * Math.sqrt(t);
      const w = width * (stem ? k : Math.min(k, head * 1.15));
      return add(p, normal(tangent), (factor * w) / 2);
    });
  const left = side(-1),
    right = side(1);
  return {
    d: band(left, right),
    shadow: band(side(0.32), right),
    lit: band(left, side(-0.05)),
    highlight: path(side(-0.69)),
    transform: `translate(${xy(end)}) rotate(${(Math.atan2(v.y, v.x) * 180) / Math.PI}) scale(${head})`,
  };
}

export function ArrowRenderer({ frame, scale: k }: { frame: Frame; scale: number }) {
  const id = useId();
  const { theme, ring, branches, trunk } = frame,
    c = arrowThemes[theme];
  const stem = trunk.length > 1 ? [{ id: "stem", points: trunk, preview: false, stem: true }] : [];
  const parts = [
    ...stem,
    ...branches.filter((b) => b.points.length > 1).map((b) => ({ ...b, stem: false })),
  ].map((p) => ({ ...p, ...ribbon(p.points, k, !!trunk.length && !p.stem, p.stem) }));
  const alpha = (p: { preview: boolean }) => (p.preview ? style.preview : 1);
  const ghost = ring ? ring.preview : branches.every((b) => b.preview);
  return (
    <g
      data-action-arrow={theme}
      data-settled={frame.settled ?? false}
      data-source={frame.actor}
      data-edge={frame.edge}
      data-from={frame.from}
      data-to={frame.to}
      data-selected={frame.selected}
      data-near={frame.near}
      opacity={frame.opacity * (ghost ? style.preview : 1)}
      style={{
        filter: `drop-shadow(${style.shadowX * k}px ${style.shadowY * k}px ${style.shadowBlur * k}px ${style.shadowColor})`,
      }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".15" y2="1">
          <stop stopColor={c.shine} />
          <stop offset=".34" stopColor={c.light} />
          <stop offset=".6" stopColor={c.body} />
          <stop offset="1" stopColor={c.dark} />
        </linearGradient>
      </defs>
      {ring && (
        <g fill="none" data-self={frame.actor}>
          <circle cx={ring.x} cy={ring.y} r={ring.r} stroke={c.ink} strokeWidth={5 * k} />
          <circle cx={ring.x} cy={ring.y} r={ring.r} stroke={c.light} strokeWidth={2.4 * k} />
        </g>
      )}
      {/* 所有外轮廓先画，后画内层，分叉接缝没有横向描边。 */}
      {parts.map((p) => (
        <path
          key={p.id}
          d={p.d}
          fill={c.ink}
          stroke={c.ink}
          strokeWidth={style.outline * 2 * k}
          strokeLinejoin="round"
          opacity={ghost ? 1 : alpha(p)}
        />
      ))}
      {parts.map((p) => (
        <g
          key={p.id}
          data-trunk={p.stem || undefined}
          data-target={p.stem ? undefined : p.id}
          data-preview={p.preview}
          opacity={ghost ? 1 : alpha(p)}
        >
          <path d={p.d} fill={c.body} />
          <path d={p.shadow} fill={c.dark} />
          <path d={p.lit} fill={c.light} />
          <path d={p.highlight} fill="none" stroke={c.shine} strokeWidth={style.glint * k} />
          {frame.dashes?.map(
            ([start, end]) =>
              start + 1 < p.points.length && (
                <path
                  key={start}
                  d={path(p.points.slice(start, end + 1))}
                  fill="none"
                  stroke={c.ink}
                  strokeDasharray={`${4 * k} ${7 * k}`}
                  strokeWidth={3 * k}
                />
              ),
          )}
          {!p.stem && (
            <g className="arrow-tip" transform={p.transform}>
              <SpearHead theme={theme} gradient={id} />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}
