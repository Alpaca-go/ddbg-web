import { useEffect, useRef } from "react";
import { paintDie } from "../dice/die";
import { revealBattleResult, watchDice } from "../dice/watch-dice";
import type { Throw } from "../dice/throws";
import {
  diceStyle as style,
  duration,
  motionEnd,
  planFlights,
  pose,
  type BoardSpace,
  type Flight,
} from "./dice-trajectory";
import type { Anchor } from "./arrow-geometry";
import "./battle-dice.css";

function measure(board: HTMLElement): BoardSpace {
  const rect = board.getBoundingClientRect();
  const units = new Map<string, Anchor>(),
    obstacles: Anchor[] = [];
  for (const el of board.querySelectorAll<HTMLElement>(
    ".tactical-zone button,.piece-number,.piece-life,.piece-status,.zone-token,.zone-danger,.zone-plus",
  )) {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const item = {
      x: box.left - rect.left + box.width / 2,
      y: box.top - rect.top + box.height / 2,
      width: box.width,
      height: box.height,
      round: !!el.dataset.unitId,
    };
    if (el.dataset.unitId) units.set(el.dataset.unitId, item);
    obstacles.push(item);
  }
  return { width: rect.width, height: rect.height, units, obstacles };
}

function draw(ctx: CanvasRenderingContext2D, roll: Throw, flights: Flight[], time: number) {
  const ten = roll.kind === "number" || roll.kind === "death";
  return flights.map((f, i) => {
    const p = pose(f, time);
    const s = f.size / 50,
      h = p.lift * style.lift * s;
    const size = f.size * (1 + p.lift * 0.13);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.save();
    const offset = style.shadow.offset * s;
    ctx.translate(offset + h * 0.1, offset + h * 0.19);
    const pixelScale = ctx.getTransform().a;
    ctx.rotate(p.yaw);
    ctx.filter = "blur(" + (style.shadow.blur * s + h * 0.13) * pixelScale + "px)";
    ctx.fillStyle = "rgba(0,0,0," + style.shadow.alpha * (1 - p.lift * 0.6) + ")";
    const r = f.size * 0.46;
    ctx.beginPath();
    ctx.roundRect(-r, -r, 2 * r, 2 * r, ten ? r * 0.75 : r * 0.24);
    ctx.fill();
    ctx.restore();
    ctx.translate(0, -h * 0.29);
    const scale = size / (ten ? 88 : 48);
    ctx.scale(scale, scale);
    paintDie(ctx, roll.kind, roll.values[i]!, p.a, p.b, p.yaw);
    ctx.restore();
    return { x: p.x, y: p.y - h * 0.29, r: size * 0.57 };
  });
}

type Batch = { roll: Throw; speed: number; origin: BoardSpace; variation: number };

export function BattleDiceOverlay() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      board = canvas.parentElement!;
    const context = canvas.getContext("2d");
    if (!context || typeof ResizeObserver === "undefined") return;
    const ctx = context;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let queue: Batch[] = [],
      frame = 0,
      started = 0,
      dirty = true;
    let flights: Flight[] = [],
      hits: ReturnType<typeof draw> = [];

    const observer = new ResizeObserver(() => {
      dirty = true;
    });
    function stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      queue = [];
      hits = [];
      started = 0;
      dirty = true;
      canvas.hidden = true;
      delete canvas.dataset.phase;
      delete canvas.dataset.kind;
      delete canvas.dataset.faces;
      revealBattleResult();
    }
    function tick(now: number) {
      try {
        const batch = queue[0];
        if (!batch) return stop();
        const { roll, speed, origin, variation } = batch;
        const { actorId, targets } = roll.battle!;
        if (!started) {
          started = now;
          dirty = true;
        }
        const reduced = media.matches;
        const ms = (now - started) / speed + (reduced ? motionEnd : 0);
        if (ms >= duration) {
          queue.shift();
          started = 0;
          hits = [];
          canvas.hidden = true;
          if (!queue.length) return stop();
          frame = requestAnimationFrame(tick);
          return;
        }
        const repaint = dirty || ms < motionEnd || !canvas.dataset.faces;
        if (dirty) {
          const scene = measure(board);
          if (!scene.width || !scene.height) return stop();
          // 结算可能已经移除死亡棋子。只给消失的角色补回事件发生时的视觉锚点。
          for (const [id, p] of origin.units)
            if (!scene.units.has(id)) {
              scene.units.set(id, {
                ...p,
                x: (p.x * scene.width) / origin.width,
                y: (p.y * scene.height) / origin.height,
              });
            }
          flights = planFlights(
            scene,
            actorId,
            targets,
            roll.values.length,
            roll.kind === "death" || roll.kind === "number",
            variation,
          );
          const ratio = Math.min(2, window.devicePixelRatio || 1);
          canvas.width = Math.round(scene.width * ratio);
          canvas.height = Math.round(scene.height * ratio);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          dirty = false;
        }

        canvas.hidden = false;
        canvas.dataset.kind = roll.kind;
        canvas.dataset.phase =
          ms < motionEnd ? "rolling" : ms > duration - style.fade ? "fading" : "landed";
        if (ms >= motionEnd) canvas.dataset.faces = roll.values.join(",");
        else delete canvas.dataset.faces;
        if (repaint) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          hits = draw(ctx, roll, flights, ms);
        }
        // 整体合成后淡出，避免圆角、阴影和贴图各自叠色。
        canvas.style.opacity = String(
          Math.max(0, Math.min(1, (ms - style.launch) / 65, (duration - ms) / style.fade)),
        );
        frame = requestAnimationFrame(tick);
      } catch {
        stop();
      }
    }
    const unsub = watchDice(
      true,
      (dice, speed) => {
        if (!dice.length) return stop();
        try {
          const origin = measure(board);
          if (!origin.width || !origin.height) return stop();
          const idle = !queue.length;
          // 连续判定按命令顺序播放，快速操作时仅保留当前批次与有限的待播结果。
          if (queue.length > 6) queue.length = 1;
          dice.forEach((roll, i) =>
            queue.push({
              roll,
              origin,
              speed: speed < 1 ? style.fast : speed,
              variation: (performance.now() * 0.0017 + i * 0.381) % 1,
            }),
          );
          if (idle) {
            board.closest(".tactical-board")?.dispatchEvent(new Event("battle-dice-start"));
            observer.observe(board);
            frame = requestAnimationFrame(tick);
          }
        } catch {
          stop();
        }
      },
      stop,
    );
    function skip(e: KeyboardEvent) {
      if (
        !queue.length ||
        e.code !== "Space" ||
        e.repeat ||
        e.isComposing ||
        document.querySelector("dialog:modal") ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      stop();
    }
    function click(e: MouseEvent) {
      if (
        !hits.length ||
        (e.target instanceof Element && e.target.closest("button,a,input,select"))
      )
        return;
      const bounds = board.getBoundingClientRect();
      if (
        hits.some(
          (p) => Math.hypot(e.clientX - bounds.left - p.x, e.clientY - bounds.top - p.y) <= p.r,
        )
      )
        stop();
    }
    window.addEventListener("keydown", skip, true);
    board.addEventListener("click", click);
    return () => {
      unsub();
      stop();
      window.removeEventListener("keydown", skip, true);
      board.removeEventListener("click", click);
    };
  }, []);
  return (
    <canvas ref={ref} className="battle-dice" data-testid="battle-dice" aria-hidden="true" hidden />
  );
}
