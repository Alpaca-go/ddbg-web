import type { BattleState, GameEvent } from "@ddbg/engine";
import type { tacticalMap } from "./tactical-map";
import { readPreparedMonsterPlan } from "@ddbg/engine";
import type { TableAction } from "../dungeon-sandbox/store";

type MapLayout = ReturnType<typeof tacticalMap>;
type Point = { x: number; y: number };

// 怪物只记录了决定的落点；多步定位沿预览中的示例路线演出，不创建新的移动决定。
export function motionPath(
  action: Extract<TableAction, { events: readonly GameEvent[] }>,
  id: string,
) {
  const route: string[] = [];
  let forced = false;
  for (const e of action.events) {
    const change = e.battleStep?.changes.find((c) => c.id === id)?.area;
    if (!change) continue;
    if (!route.length) route.push(change.from);
    const move = action.events.find(
      (m) =>
        m.type === "heroMoved" && m.actorId === id && m.from === change.from && m.to === change.to,
    );
    const shuffle = action.events.find(
      (m) => m.type === "shuffleResolved" && m.entityId === id && m.path.at(-1) === change.to,
    );
    const monster = action.events.find(
      (m) => m.type === "monsterPositioned" && m.actorId === id && m.to === change.to,
    );
    if (move?.type === "heroMoved") route.push(...move.path);
    else if (shuffle?.type === "shuffleResolved") {
      route.push(...shuffle.path);
      forced = true;
    } else if (monster?.type === "monsterPositioned" && monster.steps > 1) {
      const sample = readPreparedMonsterPlan(action.before)?.routes.find(
        (p) => p[0] === change.from && p.at(-1) === change.to,
      );
      if (sample) route.push(...sample.slice(1));
    } else if (!monster) forced = true;
    if (route.at(-1) !== change.to) route.push(change.to);
  }
  return { route: route.filter((v, i) => route[i - 1] !== v), forced };
}

export function moveFrames(
  map: MapLayout,
  route: string[],
  start: Point,
  end: Point,
  width: number,
  height: number,
  forced: boolean,
) {
  const at = ([x, y]: readonly number[]) => ({ x: (x! * width) / 100, y: (y! * height) / 100 });
  const shift = (p: Point, lift = 0, opacity = 1) => ({
    transform:
      "translate(" +
      (p.x - end.x) +
      "px," +
      (p.y - end.y - lift) +
      "px) scale(" +
      (lift ? 1.07 : 1) +
      ")",
    opacity,
  });
  const frames = [shift(start)];
  let last = start;
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1],
      to = route[i]!;
    const edge = map.edges.find(
      (e) => (e.from === from && e.to === to) || (e.to === from && e.from === to),
    );
    const next = i === route.length - 1 ? end : at(map.points.get(to)!);
    if (edge?.teleport) frames.push(shift(last, 5, 0), shift(next, 5, 0));
    else if (edge?.via.length) {
      const via = edge.from === from ? edge.via : edge.via.slice().reverse();
      frames.push(...via.map((p) => shift(at(p), 2)));
    } else if (!forced)
      frames.push(shift({ x: (last.x + next.x) / 2, y: (last.y + next.y) / 2 }, 7));
    frames.push(shift(next));
    last = next;
  }
  return frames;
}

export function playMoves(
  board: HTMLElement,
  action: TableAction,
  battle: BattleState,
  map: MapLayout,
  old: Map<string, Point>,
  settled: Map<string, Point>,
  speed: number,
) {
  if (!("events" in action)) return [];
  const animations: Animation[] = [];
  const { width, height } = board.getBoundingClientRect();
  for (const el of board.querySelectorAll<HTMLElement>("[data-unit-id]")) {
    const id = el.dataset.unitId!,
      face = el.querySelector<HTMLElement>(".moving-piece");
    const start = old.get(id),
      end = settled.get(id);
    if (!face || !start || !end) continue;
    const { route, forced } = motionPath(action, id);
    if (route.length < 2 || !route.every((s) => map.points.has(s))) continue;
    const duration = Math.min(880, (route.length - 1) * (forced ? 210 : 300)) * speed;
    const animation = face.animate(moveFrames(map, route, start, end, width, height, forced), {
      duration,
      easing: forced ? "cubic-bezier(.19,.66,.26,1)" : "ease-in-out",
    });
    animation.id = forced ? "forced-move" : "move";
    face.dataset.moving = animation.id;
    const clear = () => {
      if (!face.getAnimations().some((a) => a !== animation)) delete face.dataset.moving;
    };
    animation.onfinish = clear;
    animation.oncancel = clear;
    animations.push(animation);
  }
  const areas = new Set<string>();
  for (const e of action.events) {
    if (
      e.type !== "passiveTriggered" &&
      e.type !== "areaStressResolved" &&
      e.type !== "roomInteractionResolved" &&
      e.type !== "lootResolved" &&
      e.type !== "healingPrevented"
    )
      continue;
    const id = "entityId" in e ? e.entityId : e.actorId;
    const area = battle.entities.find((u) => u.id === id)?.areaId;
    if (e.type === "passiveTriggered" && !battle.areas.some((a) => a.id === area && e.trigger in a))
      continue;
    if (area) areas.add(area);
  }
  for (const el of board.querySelectorAll<HTMLElement>(
    ".tactical-zone[data-danger=true],.tactical-zone[data-feature]",
  )) {
    if (!areas.has(el.dataset.area!)) continue;
    const token = el.querySelector("button");
    if (token)
      animations.push(
        token.animate(
          [
            { boxShadow: "0 0 0 2px #ffe1a1", filter: "brightness(1.9)" },
            { boxShadow: "0 0 14px 6px #ffb34c99" },
            { boxShadow: "none" },
          ],
          { duration: 720 * speed },
        ),
      );
  }
  return animations;
}
