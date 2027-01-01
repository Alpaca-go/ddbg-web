import { it, expect } from "vitest";
import {
  targetTree,
  clearance,
  bestArc,
  distance,
  type Anchor,
} from "../../src/battle/arrow-geometry";
import { transition, type Drawing } from "../../src/battle/arrow-animation";
import { arrowStyle, skillTheme } from "../../src/battle/arrow-themes";

const token = (x: number, y: number): Anchor => ({ x, y, width: 40, height: 40, round: true });
const source = token(268, 500);
const a = { zone: token(268, 310), id: "first", preview: false };
const b = { zone: token(314, 310), id: "second", preview: true };
const label = { x: 291, y: 457, width: 50, height: 38 };
const field = {
  scale: 1,
  width: 600,
  height: 600,
  obstacles: [source, label, a.zone, b.zone, token(314, 500)],
};
const single: Drawing = {
  actor: "caster",
  key: "action",
  theme: "attack",
  ...targetTree(source, [a], field)!,
};
const pair: Drawing = { ...single, ...targetTree(source, [a, b], field)! };

it("分叉前主干仍在推进，分叉后两支立即延伸", () => {
  const junction = pair.trunk.at(-1)!;
  const before = transition([], [pair], arrowStyle.trunkMs - 5)[0]!;
  const after = transition([], [pair], arrowStyle.trunkMs + 5)[0]!;
  expect(distance(before.trunk.at(-1)!, junction)).toBeGreaterThan(1);
  for (const branch of after.branches) {
    expect(distance(branch.points.at(-1)!, junction)).toBeGreaterThan(1);
  }
});

it("双目标只有一条公共主干，避开区域编号并指向两个不同头像的外缘", () => {
  expect(clearance(pair.trunk[0]!, source)).toBeCloseTo(3, 1);
  expect(Math.min(...pair.trunk.map((p) => clearance(p, label)))).toBeGreaterThan(0);
  expect(pair.branches).toHaveLength(2);
  for (const target of [a, b]) {
    const branch = pair.branches.find((t) => t.id === target.id)!;
    expect(branch.preview).toBe(target.preview);
    expect(branch.points[0]).toEqual(pair.trunk.at(-1));
    expect(clearance(branch.points.at(-1)!, target.zone)).toBeCloseTo(5, 1);
  }
  expect(targetTree(source, [b, a], field)?.trunk).toEqual(pair.trunk);
});

it("主干完成后分支同步生长，增减目标时保留已有分支", () => {
  const [early] = transition([], [pair], 70);
  expect(early!.trunk.length).toBeGreaterThan(1);
  expect(early!.branches.every((x) => x.points.length === 0)).toBe(true);
  const [middle] = transition([], [pair], 125);
  expect(middle!.branches.every((x) => x.points.length > 0 && x.points.length < 45)).toBe(true);
  const [adding] = transition([{ ...single, opacity: 1 }], [pair], 20);
  const p = adding!.branches.find((r) => r.id === a.id)!.points.at(-1)!;
  expect(distance(p, single.branches[0]!.points.at(-1)!)).toBeLessThan(6);
  const [removing] = transition([{ ...pair, opacity: 1 }], [single], 30);
  expect(removing!.branches).toHaveLength(1);
  expect(removing!.branches[0]!.points.length).toBeGreaterThan(1);
  expect(transition([{ ...pair, opacity: 1 }], [], 121)).toEqual([]);
});

it("相向目标和紧邻头像可形成短分叉与侧弧，边缘曲线向棋盘内侧弯曲", () => {
  const left = { ...a, zone: token(165, 500) },
    right = { ...b, zone: token(365, 500) };
  const split = targetTree(source, [left, right], field)!;
  expect(split.branches).toHaveLength(2);
  expect(distance(source, split.trunk.at(-1)!)).toBeLessThan(45);
  const arc = bestArc(token(23, 100), token(23, 146), field)!;
  expect(Math.min(...arc.map((p) => p.x))).toBeGreaterThan(22);
  expect(Math.max(...arc.map((p) => p.x))).toBeGreaterThan(38);
});
it("优先采用试算结果，缺少试算时使用规则投影", () => {
  const skill = { rules: { effect: "heal" as const } };
  expect(skillTheme(skill, "damage", true)).toBe("attack");
  expect(skillTheme(skill, undefined, false)).toBe("support");
  expect(skillTheme({ rules: { effect: "damage" } }, "heal", false)).toBe("support");
});
