import { simulateThrow } from "./throw-motion";
import { useEffect, useRef } from "react";
import { useDungeonStore } from "../dungeon-sandbox/store";
import { paintDie, loadDice } from "./die";
import type { Throw } from "./throws";
import "./dice.css";

export function DiceTray() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tray = ref.current!,
      canvas = tray.querySelector("canvas")!,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    loadDice();
    let frame = 0;
    function stop() {
      cancelAnimationFrame(frame);
      tray.hidden = true;
    }
    function play(queue: Throw[], speed: number) {
      stop();
      const roll = queue[0];
      if (!roll) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = speed * (reduced ? 700 : 1650),
        start = performance.now();
      const n = roll.values.length;
      const {
        frames,
        width: w,
        height,
      } = simulateThrow(
        n,
        roll.kind === "death" || roll.kind === "number",
        Math.floor(start * 1000),
      );
      canvas.width = w * 2;
      canvas.height = height * 2;
      canvas.style.width = w + "px";
      tray.hidden = false;
      tray.dataset.kind = roll.kind;
      const caption = tray.querySelector("span")!;
      const result = tray.querySelector("strong")!;
      caption.textContent =
        roll.title + "　" + n + " × D" + (roll.kind === "number" || roll.kind === "death" ? 10 : 6);
      result.textContent = "";
      const draw = (now: number) => {
        const progress = Math.max(0, (now - start) / duration);
        if (progress >= 1) {
          play(queue.slice(1), speed);
          return;
        }
        tray.style.opacity = String(reduced ? 1 : Math.min(1, progress * 10, (1 - progress) * 7));
        ctx!.setTransform(2, 0, 0, 2, 0, 0);
        ctx!.clearRect(0, 0, w, height);
        const row =
          frames[Math.round((frames.length - 1) * (reduced ? 1 : Math.min(1, progress / 0.66)))]!;
        row.forEach(({ x, y, z, a, b, yaw }, i) => {
          ctx!.save();
          ctx!.translate(x, y);
          const r = roll.kind === "number" || roll.kind === "death" ? 41 : 27;
          ctx!.save();
          ctx!.translate(4 + z * 0.22, 6 + z * 0.34);
          ctx!.rotate(yaw);
          ctx!.filter = "blur(" + (5 + z * 0.26) + "px)";
          ctx!.fillStyle = "rgba(0,0,0," + (0.88 - z * 0.006) + ")";
          ctx!.beginPath();
          ctx!.roundRect(-r, -r, 2 * r, 2 * r, r === 41 ? 26 : 6);
          ctx!.fill();
          ctx!.restore();
          const zoom = 1 + z / 490;
          ctx!.scale(zoom, zoom);
          paintDie(ctx!, roll.kind, roll.values[i]!, a, b, yaw);
          ctx!.restore();
        });
        if (reduced || progress > 0.64)
          result.textContent = [roll.kind === "number" ? roll.values[0] : null, roll.result]
            .filter(Boolean)
            .join("  ·  ");
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    }
    const unsub = useDungeonStore.subscribe((s, prev) => {
      if (s.session !== prev.session || s.fileMenuOpen || s.diceSpeed === "off") stop();
      else if (s.plan !== prev.plan || s.dice !== prev.dice) {
        // 回合预演只在新增步骤时播放。撤回和整回合提交不重播。
        const dice =
          s.plan !== prev.plan
            ? (s.plan?.steps.length ?? 0) > (prev.plan?.steps.length ?? 0)
              ? s.plan?.steps.at(-1)?.dice
              : []
            : s.dice;
        play(
          dice ?? [],
          s.diceSpeed === "fast" || s.quickBattle ? 0.52 : s.diceSpeed === "slow" ? 1.35 : 1,
        );
      }
    });
    const skip = (e: KeyboardEvent) => {
      if (
        !tray.hidden &&
        e.code === "Space" &&
        !e.repeat &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]")
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
        stop();
      }
    };
    window.addEventListener("keydown", skip, true);
    tray.addEventListener("click", stop);
    return () => {
      unsub();
      stop();
      window.removeEventListener("keydown", skip, true);
      tray.removeEventListener("click", stop);
    };
  }, []);
  return (
    <div ref={ref} hidden className="dice-tray" aria-hidden="true" data-testid="dice-tray">
      <span />
      <canvas />
      <strong />
    </div>
  );
}
