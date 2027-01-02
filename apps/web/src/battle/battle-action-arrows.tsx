import { memo, useCallback, useRef, useState, type ComponentPropsWithoutRef } from "react";
import type { BattleState } from "@ddbg/engine";
import type { BoardInput } from "./tactical-board";
import { observeZones, type Layout } from "./zone-layout";
import { movementRoute, type MovementEdge } from "./movement-route";
import { type Anchor, type Field, targetTree } from "./arrow-geometry";
import { arrowScale, skillTheme, type Theme } from "./arrow-themes";
import { useArrowAnimation, type Drawing } from "./arrow-animation";
import { ArrowRenderer } from "./arrow-renderer";

type Props = ComponentPropsWithoutRef<"div"> & {
  history?: import("./battle-feedback").BattleLine | undefined;
  edges: MovementEdge[];
  input: BoardInput;
  actorId: string | undefined;
  living: BattleState["entities"];
  focused: { area: string; entity?: string } | undefined;
};
type Action = {
  actor: string;
  lockedTargets?: boolean;
  key: string;
  theme: Theme;
  targets: { id: string; preview: boolean }[];
  moves: { path: readonly string[]; selected: boolean; near: boolean }[];
};

function actionFor({
  actorId: actor,
  input,
  focused,
  living,
  edges,
  history,
}: Props): Action | undefined {
  if (history) {
    const trace = history.trace;
    if (!trace) return;
    return {
      actor: trace.actor,
      key: "history",
      theme: trace.theme,
      targets: trace.targets.map((id) => ({ id, preview: history.preview })),
      moves: trace.path ? [{ path: trace.path, selected: true, near: false }] : [],
    };
  }
  if (!actor || input.hideArrows) return;
  const origin = input.path.at(-1);
  if (input.moving && origin) {
    const preview = focused && input.area(focused.area).choose ? focused.area : undefined;
    const moves: Action["moves"] = [];
    if (preview) moves.push({ path: [...input.path, preview], selected: false, near: true });
    else if (input.path.length > 1) moves.push({ path: input.path, selected: true, near: false });
    else
      for (const { from, to } of edges) {
        const target = origin === from ? to : origin === to ? from : undefined;
        if (target && input.area(target).choose)
          moves.push({ path: [origin, target], selected: false, near: false });
      }
    return { actor, key: "move", theme: "move", moves, targets: [] };
  }
  if (input.aiming) {
    const { skill, targets } = input.aiming;
    const area = focused && input.area(focused.area);
    const hovered = focused?.entity ?? input.dockTarget ?? area?.nextTargets?.at(-1);
    const pick = hovered ? input.entity(hovered) : undefined;
    const ids = pick?.nextTargets ?? targets;
    const first = living.find((e) => e.id === ids[0]);
    if (!first) return;
    const effect = input.forecast?.find((f) => f.targetId === first.id)?.effect;
    return {
      actor,
      key: skill.id,
      theme: skillTheme(skill, effect, first.side === "hero"),
      moves: [],
      targets: ids.map((id) => ({ id, preview: !targets.includes(id) })),
    };
  }
  if (input.enemyTarget) {
    const ids = input.threats?.length ? input.threats.map((t) => t.id) : [input.enemyTarget];
    const theme =
      input.threats?.length || living.find((e) => e.id === input.enemyTarget)?.side === "hero"
        ? "attack"
        : "support";
    return {
      actor,
      key: "monster" + input.plan?.slot,
      lockedTargets: ids.length > 1,
      theme,
      moves: [],
      targets: ids.map((id) => ({ id, preview: false })),
    };
  }
}

// 只读取一次当前布局，坐标换算以本层 SVG 为准，放大图拥有独立的 CTM。
function measure(svg: SVGSVGElement, layout: Layout) {
  const matrix = svg.getScreenCTM()?.inverse();
  const board = svg.parentElement;
  if (!matrix || !board) return;
  const units = new Map<string, Anchor>(),
    areas = new Map<string, Anchor>();
  const obstacles: Anchor[] = [];
  for (const el of board.querySelectorAll<HTMLElement>(
    ".tactical-zone,.tactical-zone button,.piece-life,.piece-status,.piece-number,.zone-token,.zone-danger,.zone-plus,[data-record-ghost]",
  )) {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const a = new DOMPoint(box.left, box.top).matrixTransform(matrix),
      b = new DOMPoint(box.right, box.bottom).matrixTransform(matrix);
    const zone = {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      width: Math.abs(b.x - a.x),
      height: Math.abs(b.y - a.y),
      round: !!el.dataset.unitId || !!el.dataset.recordGhost,
    };
    if (el.dataset.area) {
      areas.set(el.dataset.area, zone);
      continue;
    }
    if (el.dataset.unitId && !units.has(el.dataset.unitId)) units.set(el.dataset.unitId, zone);
    if (el.dataset.recordGhost) units.set(el.dataset.recordGhost, zone);
    obstacles.push(zone);
  }
  const { width, height } = layout;
  const field: Field = {
    width,
    height,
    obstacles,
    scale: arrowScale(width, height),
  };
  return { field, units, areas };
}

function draw(
  action: Action,
  edges: MovementEdge[],
  scene: NonNullable<ReturnType<typeof measure>>,
) {
  const { field, units, areas } = scene;
  const { actor, key, theme } = action;
  const source = units.get(actor);
  const result: Drawing[] = [];
  if (!source) return result;
  for (const { path, selected, near } of action.moves) {
    const route = movementRoute(field, areas, edges, path, source);
    // 多步怪物定位可能只记录了起终点。用虚线连接，不补造中间格。
    if (!route && key === "history") {
      const id = path.at(-1)!;
      const zone = areas.get(id);
      const tree = zone && targetTree(source, [{ id, zone, preview: true }], field);
      const branch = tree?.branches[0];
      if (tree && branch)
        result.push({ actor, theme, key, ...tree, dashes: [[0, branch.points.length - 1]] });
    }
    if (route)
      result.push({
        actor,
        theme,
        key: path.join("/"),
        edge: route.keys.join(" "),
        from: path[0]!,
        to: path.at(-1)!,
        selected,
        near,
        dashes: route.dashes,
        trunk: [],
        branches: [{ id: path.at(-1)!, points: route.points, preview: !selected }],
      });
  }
  const others = action.targets.flatMap((t) => {
    const zone = units.get(t.id);
    if (!zone) return [];
    if (t.id !== actor) return [{ ...t, zone }];
    result.push({
      key: key + "/self",
      actor,
      theme,
      trunk: [],
      branches: [],
      ring: { preview: t.preview, x: source.x, y: source.y, r: source.width / 2 + 4 * field.scale },
    });
    return [];
  });
  const tree = targetTree(source, others, field);
  if (tree) result.push({ key, actor, theme, ...tree, lockedTargets: !!action.lockedTargets });
  return result;
}

type SurfaceProps = {
  layout: Layout;
  action: Action | undefined;
  edges: MovementEdge[];
  revision: string;
  quick: boolean;
};
const Surface = memo(
  function Surface({ layout, action, edges, quick }: SurfaceProps) {
    const svg = useRef<SVGSVGElement>(null);
    const build = useCallback(() => {
      if (!action || !svg.current) return [];
      const scene = measure(svg.current, layout);
      return scene ? draw(action, edges, scene) : [];
    }, [action, edges, layout]);
    const frames = useArrowAnimation(build, quick, action?.key === "history");
    const scale = arrowScale(layout.width, layout.height);
    return (
      <svg
        ref={svg}
        aria-hidden="true"
        className="action-arrows"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {frames.map((frame) => (
          <ArrowRenderer key={frame.key} frame={frame} scale={scale} />
        ))}
      </svg>
    );
  },
  (a, b) => a.layout === b.layout && a.quick === b.quick && a.revision === b.revision,
);

export function BattleActionArrows(props: Props) {
  const { edges, input, actorId, living, focused, children, history, ...rest } = props;
  const [layout, setLayout] = useState<Layout>();
  const ref = useCallback((board: HTMLDivElement | null) => observeZones(board, setLayout), []);
  const action = actionFor({ edges, input, actorId, living, focused, history });
  // 只在实际绘制输入变化时测量棋盘，避免无关的提示栏更新重播动画。
  const revision = action
    ? JSON.stringify({
        action,
        history: history && [...history.positions],
        edges: action.moves.length ? edges.map((e) => [e.key, e.teleport, e.via]) : [],
        positions: living.map((e) => [e.id, e.areaId]),
      })
    : "";
  return (
    <div {...rest} ref={ref}>
      {layout && (
        <Surface
          key={history ? "history" : actorId}
          layout={layout}
          action={action}
          edges={edges}
          revision={revision}
          quick={!!input.quickBattle}
        />
      )}
      {children}
    </div>
  );
}
