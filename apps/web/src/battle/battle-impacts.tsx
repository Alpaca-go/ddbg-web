import { useLayoutEffect, useRef } from "react";
import type { BattleState } from "@ddbg/engine";
import type { BattleFeedback } from "../tabletop/sections/battle-record";
import { StatusImage } from "../shared/status-tray";
import { AidIcon } from "../card-art/player-aid-icon";
import { monsterNumbers, TokenFace } from "./battle-insight";
import { heroName } from "../shared/hero-name";
import type { Impact } from "./battle-feedback";
import "./battle-impacts.css";
import { playMoves } from "./piece-motion";
import type { tacticalMap } from "./tactical-map";

type Point = { x: number; y: number };
type Box = Point & { w: number; h: number };

// 同区目标并排或错层，避免两个结果盖在一起。坐标限于棋盘内部，永远不参与版图布局。
export function labelPosition(
  point: Point,
  w: number,
  h: number,
  width: number,
  height: number,
  used: Box[],
) {
  const bound = (x: number, y: number) => ({
    x: Math.max(2, Math.min(width - w - 2, x)),
    y: Math.max(2, Math.min(height - h - 2, y)),
    w,
    h,
  });
  const start = bound(point.x - w / 2, point.y - h - 26);
  const candidates = [
    start,
    bound(point.x - w / 2, point.y + 26),
    bound(point.x - w - 27, point.y - h / 2),
    bound(point.x + 27, point.y - h / 2),
  ];
  for (const a of used) {
    candidates.push(
      bound(a.x - w - 5, start.y),
      bound(a.x + a.w + 5, start.y),
      bound(start.x, a.y - h - 5),
      bound(start.x, a.y + a.h + 5),
    );
  }
  // 先尝试离受击者最近的位置，不能按区域的 DOM 顺序把浮字放到棋盘另一端。
  const distance = (box: Box) => Math.hypot(box.x + w / 2 - point.x, box.y + h / 2 - point.y);
  return (
    candidates
      .sort((a, b) => distance(a) - distance(b))
      .find((c) =>
        used.every(
          (a) =>
            c.x + c.w + 3 <= a.x ||
            c.x >= a.x + a.w + 3 ||
            c.y + c.h + 3 <= a.y ||
            c.y >= a.y + a.h + 3,
        ),
      ) ?? start
  );
}

export function BattleImpacts({
  feedback,
  battle,
  map,
}: {
  feedback: BattleFeedback;
  battle: BattleState;
  map: ReturnType<typeof tacticalMap>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, Point>());
  const { show, action, impacts, fast, off } = feedback;
  const grouped = new Map<string, Impact[]>();
  if (show)
    for (const p of impacts) {
      const group = grouped.get(p.id) ?? [];
      group.push(p);
      grouped.set(p.id, group);
    }
  useLayoutEffect(() => {
    const layer = ref.current!;
    const board = layer.parentElement!;
    const old = previous.current;
    const units = new Map(
      Array.from(
        board.querySelectorAll<HTMLElement>("[data-unit-id]"),
        (u) => [u.dataset.unitId!, u] as const,
      ),
    );
    const locate = () => {
      const rect = layer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const center = (el: HTMLElement) => {
        const box = el.getBoundingClientRect();
        return { x: box.left + box.width / 2 - rect.left, y: box.top + box.height / 2 - rect.top };
      };
      const points = new Map(Array.from(units, ([id, el]) => [id, center(el)] as const));
      previous.current = points;
      const used = Array.from(
        board.querySelectorAll<HTMLElement>(".tactical-zone > button, button[data-unit-id]"),
        (el) => {
          const { x, y, width: w, height: h } = el.getBoundingClientRect();
          return { x: x - rect.left, y: y - rect.top, w, h };
        },
      );
      for (const node of layer.querySelectorAll<HTMLElement>("[data-impact]")) {
        const id = node.dataset.impact!;
        const zone = Array.from(board.querySelectorAll<HTMLElement>("[data-area]")).find(
          (n) => n.dataset.area === node.dataset.areaId,
        );
        const pt = points.get(id) ?? old.get(id) ?? (zone && center(zone));
        if (!pt) {
          node.hidden = true;
          continue;
        }
        const box = labelPosition(
          pt,
          node.offsetWidth,
          node.offsetHeight,
          rect.width,
          rect.height,
          used,
        );
        used.push(box);
        node.style.left = box.x + "px";
        node.style.top = box.y + "px";
        node.style.setProperty("--token-x", pt.x - box.x + "px");
        node.style.setProperty("--token-y", pt.y - box.y + "px");
      }
    };
    locate();
    const observer = new ResizeObserver(locate);
    observer.observe(layer);
    if (!show || !action || !("events" in action)) return () => observer.disconnect();
    // 同一棋子可能连续受击，重用节点时也要从第一帧开始。
    for (const animation of layer.getAnimations({ subtree: true })) animation.currentTime = 0;
    const animations: Animation[] = [];
    if (!off && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animations.push(
        ...playMoves(board, action, battle, map, old, previous.current, fast ? 0.52 : 1),
      );
      const root = board.closest(".tt-root");
      for (const [id, piece] of units) {
        const group = impacts.filter((p) => p.id === id);
        if (!group.length) continue;
        const hurt = group.find(
          (p) => p.tone === "hit" || p.tone === "crit" || p.tone === "riposte",
        );
        const aid = group.some((p) => p.tone === "heal" || p.tone === "relief");
        const dodge = group.some((p) => p.tone === "miss");
        const amount = hurt?.tone === "crit" ? 7 : 4;
        const color = hurt ? "#ff3426" : aid ? "#64ffbb" : dodge ? "#cef2ff" : "#ffd778";
        const time = fast ? 190 : 360;
        const frames = hurt
          ? [0, -amount, amount, -amount * 0.6, amount * 0.45, 0]
          : dodge
            ? [0, 10, 0]
            : [0, 0];
        const face = piece.querySelector(".piece-face");
        if (face)
          animations.push(
            face.animate(
              frames.map((x) => ({ transform: "translateX(" + x + "px)" })),
              { duration: time, easing: "ease-out" },
            ),
          );
        const party = root?.querySelector(
          '[data-testid="tabletop-hero-row-' + CSS.escape(id) + '"] .party-portrait',
        );
        for (const el of [piece, party]) {
          if (el)
            animations.push(
              el.animate(
                [
                  { boxShadow: "0 0 0 1px " + color, filter: "brightness(1.5)" },
                  { boxShadow: "0 0 14px 5px " + color, offset: 0.24 },
                  { boxShadow: "0 0 0 transparent" },
                ],
                { duration: time * 1.45, easing: "ease-out" },
              ),
            );
        }
        if (hurt && face)
          animations.push(
            face.animate([{ opacity: 0.38 }, { opacity: 0.78, offset: 0.18 }, { opacity: 0 }], {
              duration: time,
              pseudoElement: "::after",
            }),
          );
      }
    }
    const skip = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !e.defaultPrevented &&
        !(e.target instanceof Element && e.target.closest("button,input,textarea,select"))
      )
        animations.forEach((a) => a.cancel());
    };
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("keydown", skip);
      observer.disconnect();
      animations.forEach((a) => a.cancel());
    };
  }, [action, show, impacts, battle, fast, off]);
  return (
    <div
      ref={ref}
      className="battle-impacts"
      aria-hidden="true"
      data-speed={off ? "off" : fast ? "fast" : "normal"}
      data-kind={action?.kind}
    >
      {[...grouped].map(([id, items]) => {
        const death = items.find((p) => p.tone === "death");
        const unit = battle.entities.find((e) => e.id === id);
        const number = monsterNumbers(battle.entities).get(id);
        const label = unit?.hero ? heroName(unit.hero) : number ? number + "号" : "";
        return (
          <div key={id} data-impact={id} data-area-id={death?.area}>
            {death && unit && (
              <div className="fallen-piece">
                <TokenFace e={unit} fallback="×" />
              </div>
            )}
            <div className="impact-stack">
              <small>
                {action?.kind === "preview" ? "预演" : "结算"}
                {label && " · " + label}
              </small>
              {items.map((p, i) => (
                <b key={i} data-tone={p.tone} data-critical={p.critical || p.tone === "crit"}>
                  {p.icon === "protection" ? (
                    <AidIcon kind="protection" />
                  ) : p.icon ? (
                    <StatusImage kind={p.icon} />
                  ) : p.tone === "stress" || p.tone === "relief" ? (
                    <AidIcon kind="stress" />
                  ) : null}
                  {p.text}
                </b>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
