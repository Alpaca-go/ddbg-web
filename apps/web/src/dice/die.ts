import { faces, type Kind } from "./throws";
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const avg = (vs: V[]): V =>
  vs.reduce<V>(
    (p, v) => [p[0] + v[0] / vs.length, p[1] + v[1] / vs.length, p[2] + v[2] / vs.length],
    [0, 0, 0],
  );
function face(vertices: V[], up: V) {
  const center = avg(vertices),
    z = unit(cross(sub(vertices[1]!, vertices[0]!), sub(vertices[2]!, vertices[0]!)));
  if (dot(center, z) < 0) z.splice(0, 3, -z[0], -z[1], -z[2]);
  const x = unit(cross(up, z)),
    y = cross(z, x);
  return { vertices, center, x, y, z };
}
const cube = Array.from({ length: 6 }, (_, i) => {
  const axis = i % 3,
    s = i < 3 ? 1 : -1;
  const p = (x: number, y: number): V =>
    axis === 0 ? [s, x, y] : axis === 1 ? [y, s, x] : [x, y, s];
  return face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], sub(p(0, -1), p(0, 0)));
});
// 五方偏方面体。赤道环交替高低，使风筝形四个顶点共面。
const pole = 1.19,
  step = Math.PI / 5,
  h = (pole * (1 - Math.cos(step))) / (1 + Math.cos(step));
const ring = (i: number): V => [Math.cos(i * step), Math.sin(i * step), i % 2 ? h : -h];
const ten = Array.from({ length: 10 }, (_, i) => {
  const tip: V = [0, 0, i % 2 ? -pole : pole];
  return face([tip, ring(i - 1), ring(i), ring(i + 1)], sub(tip, ring(i)));
});
// 将各面向内平移一个圆角半径。内核外包等半径的圆柱和球面，保留原来的平面高度。
function roundedMesh(mesh: ReturnType<typeof face>[], radius: number) {
  const depth = dot(mesh[0]!.center, mesh[0]!.z);
  const inset = 1 - radius / depth;
  const edges = mesh.flatMap((f, i) =>
    f.vertices.flatMap((p, k) => {
      const q = f.vertices[(k + 1) % f.vertices.length]!;
      // 同一条棱只绘制一次。用平面距离容纳十面骰环首尾的浮点误差。
      const j = mesh.findIndex(
        (other, index) =>
          index > i &&
          Math.abs(dot(p, other.z) - depth) < 1e-6 &&
          Math.abs(dot(q, other.z) - depth) < 1e-6,
      );
      return j < 0 ? [] : [{ p, q, i, j }];
    }),
  );
  const vertices = mesh
    .flatMap((f) => f.vertices)
    .filter((v, i, all) => all.findIndex((p) => Math.hypot(...sub(p, v)) < 1e-6) === i);
  return { mesh, edges, vertices, radius, inset };
}
// 两种骰子的屏幕圆角半径均约为 5 像素。六面骰对面关系来自印刷展开图。
const d6 = roundedMesh(
  [0, 1, 4, 2, 3, 5].map((i) => cube[i]!),
  0.22,
);
const d10 = roundedMesh(ten, 0.115);

const files = {
  number: "D10_Number",
  death: "D10_Death_Door",
  provision: "D6_Provision",
  exploration: "D6_Exploration",
};
const textures = new Map<string, HTMLCanvasElement>();
export function loadDice() {
  for (const kind of Object.keys(files) as Kind[]) {
    const img = new Image();
    img.onload = () =>
      faces[kind].forEach((value, i) => {
        if (value === "blank") return;
        const number = kind === "number",
          death = kind === "death",
          s = number ? 96 : death ? 138 : 120;
        // 第 2 页独立图样，以仓库印刷缓存尺寸为基准。
        const [x, y, w, height] = number
          ? [[157, 268, 381, 492, 607][i % 5]!, i < 5 ? 365 : 531, 789, 1182]
          : death
            ? [143, 145, 291, 288]
            : kind === "provision"
              ? [[177, 399, 176, 399, 176, 402][i]!, [237, 233, 410, 407, 584, 583][i]!, 561, 809]
              : [i % 2 ? 395 : 209, [237, 383, 527][i >> 1]!, 594, 762];
        const tile = document.createElement("canvas");
        tile.width = tile.height = s;
        const ctx = tile.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(
          img,
          ((x! - s / 2) * img.width) / w!,
          ((y! - s / 2) * img.height) / height!,
          (s * img.width) / w!,
          (s * img.height) / height!,
          0,
          0,
          s,
          s,
        );
        const data = ctx.getImageData(0, 0, s, s);
        for (let j = 0; j < data.data.length; j += 4) {
          const v = death ? data.data[j + 1]! : data.data[j]!;
          data.data[j + 3] = kind === "exploration" || death ? (v - 40) * 1.3 : (245 - v) * 1.25;
        }
        ctx.putImageData(data, 0, 0);
        textures.set(kind + value, tile);
      });
    img.src =
      "/print-card-art/png/DARKEST_DUNGEON_PRINT_EN_WAVE_1_MG_DD_01_EN_COREBOX_Print_01_DD_DICE_COREBOX_DD_COREBOX_DICE_" +
      files[kind] +
      ".pdf_p002.png";
  }
}
const colors: Record<Kind, V> = {
  number: [174, 169, 162],
  death: [189, 22, 28],
  exploration: [48, 43, 41],
  provision: [243, 232, 211],
};
const offset = (p: V, n: V, r: number): V => [p[0] + r * n[0], p[1] + r * n[1], p[2] + r * n[2]];

const halfVector = unit([-0.32, -0.42, 1]);
function light(base: V, n: V) {
  const diffuse = 0.54 + 0.46 * n[2] - 0.19 * n[0] - 0.23 * n[1];
  const gloss = 0.29 * Math.pow(Math.max(0, dot(n, halfVector)), 32);
  return base.map((v) => Math.round(v * diffuse + (255 - v * diffuse) * gloss));
}
const shade = (base: V, n: V) => "rgb(" + light(base, n).join(",") + ")";

// 球形顶点与圆柱棱共用光照。正交投影下球面受光与姿态无关，每种材质只生成一次。
const caps = new Map<Kind, HTMLCanvasElement>();
function corner(kind: Kind) {
  const cached = caps.get(kind);
  if (cached) return cached;
  const tile = document.createElement("canvas");
  const size = 48;
  tile.width = tile.height = size;
  const ctx = tile.getContext("2d");
  if (!ctx) return;
  const pixels = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = (2 * ((i % size) + 0.5)) / size - 1,
      y = (2 * (Math.floor(i / size) + 0.5)) / size - 1;
    const z2 = 1 - x * x - y * y;
    if (z2 < 0) continue;
    pixels.data.set([...light(colors[kind], [x, y, Math.sqrt(z2)]), 255], 4 * i);
  }
  ctx.putImageData(pixels, 0, 0);
  caps.set(kind, tile);
  return tile;
}
function polygon(ctx: CanvasRenderingContext2D, points: V[]) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
}

// 背向镜头的相邻面只需画到轮廓切线，防止背面色带翻到正面。
const visibleNormal = (a: V, b: V) =>
  a[2] >= 0 ? a : unit(offset(a, sub(b, a), -a[2] / (b[2] - a[2])));

export function paintDie(
  ctx: CanvasRenderingContext2D,
  kind: Kind,
  value: string,
  a: number,
  b: number,
  yaw = 0,
) {
  const isTen = faces[kind].length === 10;
  const { mesh, edges, vertices, inset, radius } = isTen ? d10 : d6;
  const landed = mesh[faces[kind].indexOf(value)]!;
  if (!landed) return;
  // 把自旋也计入法线，保持桌面光源固定。
  const ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  const rotate = (v: V): V => {
    const x = dot(v, landed.x),
      y = dot(v, landed.y),
      z = dot(v, landed.z);
    const u = x * ca + z * sa,
      w = z * ca - x * sa,
      t = y * cb - w * sb;
    return [u * cy - t * sy, u * sy + t * cy, w * cb + y * sb];
  };
  ctx.save();
  ctx.scale(isTen ? 44 : 24, isTen ? 44 : 24);
  const base = colors[kind];
  const normals = mesh.map((f) => rotate(f.z));
  const core = (v: V): V => {
    const [x, y, z] = rotate(v);
    return [x * inset, y * inset, z * inset];
  };
  // 圆头描边包住内核的投影，在任意滚动角度下都能封住顶点。
  ctx.strokeStyle = ctx.fillStyle = shade(base, [0, 0, 0.65]);
  ctx.lineJoin = "round";
  ctx.lineWidth = radius * 2;
  mesh.forEach((f, i) => {
    if (normals[i]![2] <= 0.001) return;
    polygon(ctx, f.vertices.map(core));
    ctx.fill();
    ctx.stroke();
  });
  const cap = corner(kind);
  if (cap)
    for (const v of vertices) {
      const [x, y] = core(v);
      ctx.drawImage(cap, x - radius, y - radius, 2 * radius, 2 * radius);
    }
  // 沿棱的投影法向插值受光，两个端点分别与相邻平面相切。
  for (const { p, q, i, j } of edges) {
    const a = normals[i]!,
      b = normals[j]!;
    if (Math.max(a[2], b[2]) <= 0.001) continue;
    const left = visibleNormal(a, b),
      right = visibleNormal(b, a);
    const start = core(p),
      end = core(q);
    const l = offset(start, left, radius);
    const dx = end[0] - start[0],
      dy = end[1] - start[1];
    const across = sub(right, left);
    const project = (v: V) => dx * v[1] - dy * v[0];
    const span = project(across);
    if (Math.abs(span) < 1e-6) continue;
    const width = (radius * span) / (dx * dx + dy * dy);
    const band = ctx.createLinearGradient(l[0], l[1], l[0] - dy * width, l[1] + dx * width);
    const arc: V[] = [];
    for (let k = 0; k <= 8; k++) {
      const n = unit(offset(left, across, k / 8));
      const t = project(sub(n, left)) / span;
      band.addColorStop(Math.min(1, Math.max(0, t)), shade(base, n));
      arc.push(n);
    }
    polygon(ctx, [
      ...arc.map((n) => offset(start, n, radius)),
      ...arc.reverse().map((n) => offset(end, n, radius)),
    ]);
    ctx.fillStyle = band;
    ctx.fill();
  }
  for (const [i, f] of mesh.entries()) {
    const z = normals[i]!;
    if (z[2] <= 0.001) continue;
    polygon(
      ctx,
      f.vertices.map((v) => offset(core(v), z, radius)),
    );
    ctx.fillStyle = shade(base, z);
    ctx.fill();
    ctx.save();
    ctx.clip();
    const c = rotate(f.center),
      u = rotate(f.x),
      v = rotate(f.y);
    const symbol = faces[kind][i]!;
    const texture = textures.get(kind + symbol);
    ctx.save();
    ctx.transform(u[0], u[1], v[0], v[1], c[0], c[1]);
    const size = isTen ? (kind === "death" ? 1.02 : 0.86) : 1.72;
    if (texture) ctx.drawImage(texture, -size / 2, -size / 2, size, size);
    else if (symbol !== "blank") {
      ctx.fillStyle = kind === "exploration" ? "#ff5541" : kind === "death" ? "white" : "#231713";
      ctx.font = "bold " + (isTen ? 0.54 : 0.48) + "px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(symbol === "skull" ? "☠" : symbol, 0, 0, size);
    }
    ctx.restore();
    const g = ctx.createLinearGradient(-1, -1, 0.9, 1);
    g.addColorStop(0, "#fff0ce36");
    g.addColorStop(0.55, "#fff8e500");
    g.addColorStop(1, "#18080020");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
