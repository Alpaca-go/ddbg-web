import { useLayoutEffect, useRef, useState } from "react";
import { distance, mix, resample, type Line, type Tree } from "./arrow-geometry";
import { arrowStyle as style, type Theme } from "./arrow-themes";

export type Drawing = Tree & {
  key: string;
  theme: Theme;
  actor: string;
  lockedTargets?: boolean;
  edge?: string;
  from?: string;
  to?: string;
  selected?: boolean;
  near?: boolean;
  ring?: { x: number; y: number; r: number; preview: boolean };
  dashes?: [number, number][];
};
export type Frame = Drawing & { opacity: number; settled?: boolean };
const ease = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;
function slice(line: Line, t: number) {
  if (t >= 1 || line.length < 2) return line;
  if (t <= 0) return [];
  const pos = t * (line.length - 1),
    i = Math.floor(pos);
  return [...line.slice(0, i + 1), mix(line[i]!, line[i + 1]!, pos - i)];
}
const morph = (a: Line, b: Line, t: number) => {
  if (!a.length || t >= 1) return b;
  const start = a.length === b.length ? a : resample(a, b.length - 1);
  return b.map((p, i) => mix(start[i]!, p, t));
};

// 过渡只持有上一帧的绘图坐标。改单/多目标时，复用保留分支的前半段作为主干。
export function transition(prev: Frame[], next: Drawing[], ms: number): Frame[] {
  const fade = ease(ms / style.fadeMs);
  const frames: Frame[] = [];
  for (const item of next) {
    const old = prev.find((p) => p.key === item.key);
    const multi = item.trunk.length > 0;
    let stem = old?.trunk ?? [];
    const retained = old?.branches.find((b) => item.branches.some((n) => n.id === b.id));
    let tail: Line | undefined;
    if (multi && !stem.length && retained && retained.points.length > 2) {
      const line = retained.points,
        b = item.trunk.at(-1)!;
      let j = 1;
      for (let i = 2; i < line.length - 1; i++)
        if (distance(line[i]!, b) < distance(line[j]!, b)) j = i;
      stem = line.slice(0, j + 1);
      tail = line.slice(j);
    }
    const progress = ease(ms / style.branchMs);
    const trunk = multi
      ? stem.length
        ? morph(stem, item.trunk, progress)
        : slice(item.trunk, ms / style.trunkMs)
      : [];
    // 主干匀速穿过分叉点，分支以非零速度接续，只在抵达目标时减速至零。
    const t = Math.max(0, Math.min(1, (ms - style.trunkMs) / style.branchMs));
    const grow = multi ? (retained ? progress : t + t * t * (1 - t)) : ease(ms / style.singleMs);
    const branches = item.branches.map((branch) => {
      const previous = old?.branches.find((b) => b.id === branch.id);
      let line = previous?.points ?? [];
      if (previous === retained && tail) line = tail;
      if (!multi && old?.trunk.length && previous) line = [...old.trunk, ...line];
      const points = line.length
        ? morph(line, branch.points, progress)
        : slice(branch.points, grow);
      if (trunk.length && points.length && progress < 1) points[0] = trunk.at(-1)!;
      return { ...branch, points };
    });
    frames.push({ ...item, trunk, branches, opacity: item.ring ? fade : 1 });
    if (old && fade < 1) {
      const removed = old.branches.filter((b) => !item.branches.some((n) => n.id === b.id));
      if (removed.length)
        frames.push({
          ...old,
          key: old.key + "/exit",
          branches: removed,
          trunk: [],
          opacity: old.opacity * (1 - fade),
        });
    }
  }
  if (fade < 1)
    for (const item of prev)
      if (!next.some((p) => p.key === item.key) && !item.key.endsWith("/exit"))
        frames.push({ ...item, opacity: item.opacity * (1 - fade) });
  return frames;
}

export function useArrowAnimation(build: () => Drawing[], quick: boolean, still = false) {
  const [frames, set] = useState<Frame[]>([]);
  const current = useRef<Frame[]>([]);
  useLayoutEffect(() => {
    let drawings: Drawing[];
    try {
      drawings = build();
    } catch {
      drawings = [];
    }
    const prev = current.current;
    if (!drawings.length && !prev.length) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const duration = Math.max(style.singleMs, style.trunkMs + style.branchMs, style.fadeMs);
    let handle = 0,
      timer = 0;
    const start = performance.now();
    const factor = quick ? style.fastFactor : 1;
    const full = drawings.map((d) => ({ ...d, opacity: 1, settled: true }));
    if (still) {
      current.current = full;
      set(full);
      return;
    }
    // 已锁定的怪物群攻保持完整分支，避免循环收回时看不清各受击者。
    const repeat = drawings.some((d) => !d.ring && !d.lockedTargets);
    function schedule() {
      handle = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      const elapsed = Math.max(0, now - start) / factor;
      const first = elapsed < style.cycleMs;
      const ms = elapsed % style.cycleMs;
      const fadeAt = style.cycleMs - style.replayFadeMs;
      if (media.matches) {
        current.current = full;
      } else if (first && ms < duration) {
        current.current = transition(prev, drawings, ms);
        schedule();
      } else if (!repeat) {
        current.current = full;
      } else if (!first && ms < style.replayMs) {
        // 后续循环只重放已计算的路径，不重新测量棋盘或改变目标。
        current.current = drawings.map((d, i) =>
          d.ring
            ? full[i]!
            : transition(
                [],
                [d],
                (ms / style.replayMs) *
                  (d.trunk.length ? style.trunkMs + style.branchMs : style.singleMs),
              )[0]!,
        );
        schedule();
      } else if (ms < fadeAt) {
        current.current = full;
        timer = window.setTimeout(schedule, (fadeAt - ms) * factor);
      } else {
        const t = (ms - fadeAt) / style.replayFadeMs;
        current.current = full.map((d) =>
          d.ring ? d : { ...d, opacity: 1 - t * t * (3 - 2 * t) },
        );
        schedule();
      }
      set(current.current);
    }
    function cancel() {
      cancelAnimationFrame(handle);
      window.clearTimeout(timer);
    }
    function restart() {
      cancel();
      schedule();
    }
    media.addEventListener("change", restart);
    schedule();
    return () => {
      cancel();
      media.removeEventListener("change", restart);
    };
  }, [build, quick, still]);
  return frames;
}
