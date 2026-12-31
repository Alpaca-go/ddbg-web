interface Zone {
  x: number;
  y: number;
  width: number;
  height: number;
}

function inside(center: number, size: number, limit: number) {
  const margin = Math.min(limit / 2, size / 2 + 4);
  return Math.min(limit - margin, Math.max(margin, center));
}

/** 仅调整呈现。保留底图、印刷锚点与相邻关系，在棋盘边缘留出焦点框。 */
export function fitZones(anchors: readonly Zone[], width: number, height: number) {
  const spacing = 3;
  const zones = anchors.map((a) => ({
    ...a,
    x: inside(a.x, a.width, width),
    y: inside(a.y, a.height, height),
  }));
  // 向交叠较少的一侧均分位移，靠边的一方让不了时由邻区补足。
  for (let pass = 0; pass < zones.length * 2; pass++) {
    let moved = false;
    for (const [i, a] of zones.entries()) {
      for (let j = 0; j < i; j++) {
        const b = zones[j]!;
        const dx = (a.width + b.width) / 2 + spacing - Math.abs(a.x - b.x);
        const dy = (a.height + b.height) / 2 + spacing - Math.abs(a.y - b.y);
        if (Math.min(dx, dy) <= 0.1) continue;
        // 极窄棋盘上一整列塞满时，留一轮改向另一轴错开。
        const alternate = pass === zones.length && Math.min(dx, dy) > spacing;
        const horizontal = alternate ? dx >= dy : dx < dy;
        const axis = horizontal ? "x" : "y";
        const size = axis === "x" ? "width" : "height";
        const limit = axis === "x" ? width : height;
        const gap = (a[size] + b[size]) / 2 + spacing;
        const [lo, hi] = a[axis] < b[axis] ? [a, b] : [b, a];
        const min = inside((lo[axis] + hi[axis] - gap) / 2, lo[size], limit);
        hi[axis] = inside(min + gap, hi[size], limit);
        lo[axis] = inside(hi[axis] - gap, lo[size], limit);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return zones;
}

/** 仅在板块或棋子组尺寸改变时重新排布。每次都从印刷锚点计算，避免缩放累积偏移。 */
export function observeZones(board: HTMLDivElement | null) {
  if (!board || typeof ResizeObserver === "undefined") return;
  const nodes = Array.from(board.querySelectorAll<HTMLElement>(".tactical-zone"));
  // 只移动两端，保留底图要求绕行的每一个转角。
  const ends = new Map<string, DOMPoint[]>();
  for (const line of board.querySelectorAll<SVGPolylineElement>("polyline[data-from][data-to]")) {
    const points = line.points;
    for (const [id, index] of [
      [line.dataset.from!, 0],
      [line.dataset.to!, points.length - 1],
    ] as const) {
      const list = ends.get(id) ?? [];
      list.push(points.getItem(index));
      ends.set(id, list);
    }
  }
  const observer = new ResizeObserver(() => {
    const { width, height } = board.getBoundingClientRect();
    if (!width || !height) return;
    const anchors = nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return {
        x: (parseFloat(node.style.left) * width) / 100,
        y: (parseFloat(node.style.top) * height) / 100,
        width: box.width,
        height: box.height,
      };
    });
    const zones = fitZones(anchors, width, height);
    nodes.forEach((node, i) => {
      // 只按整像素平移，避免亚像素变换使 24px 点击区的边界产生舍入误差。
      const dx = Math.round(zones[i]!.x - anchors[i]!.x);
      const dy = Math.round(zones[i]!.y - anchors[i]!.y);
      node.style.translate = dx || dy ? `${dx}px ${dy}px` : "";
      for (const point of ends.get(node.dataset.area!) ?? []) {
        point.x = ((anchors[i]!.x + dx) * 100) / width;
        point.y = ((anchors[i]!.y + dy) * 100) / height;
      }
    });
  });
  observer.observe(board);
  for (const node of nodes) observer.observe(node);
  return () => observer.disconnect();
}
