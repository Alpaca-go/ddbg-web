import type { BattleState } from "@ddbg/engine";
import { tileAnchors, tileBends, type TilePoint } from "./tile-anchors";

type Area = BattleState["areas"][number];

// 窄横带里把棋子排成一行，避免跨过上下边界。
const strips: Readonly<Record<string, readonly string[]>> = {
  "room_tile:ruins:01": ["B", "E"],
  "room_tile:ruins:02": ["A"],
  "room_tile:ruins:03": ["D", "E", "I", "J"],
  "room_tile:ruins:04": ["S7", "S9"],
  "room_tile:darkest:11": ["K"],
  "room_tile:darkest:12": ["A", "K"],
  "room_tile:weald:07": ["J"],
  "room_tile:weald:08": ["D"],
  "room_tile:weald:11": ["J"],
  "room_tile:cove:02": ["B"],
  "room_tile:cove:10": ["J"],
  "room_tile:warrens:03": ["I"],
  "room_tile:warrens:12": ["E"],
};

export function tacticalMap(
  areas: readonly Area[],
  tileId: string | undefined,
  path: readonly string[],
) {
  const anchors = tileId && tileAnchors[tileId];
  // 旧存档或示意战斗可能沿用房名。整套区域不匹配时不叠印刷图。
  const printed =
    anchors && Object.keys(anchors).length === areas.length && areas.every((a) => anchors[a.id]);
  const room = printed ? tileId : undefined;
  const bends = room ? tileBends[room] : undefined;
  const points = new Map<string, TilePoint>();
  areas.forEach((a, i) => {
    const angle = (i / areas.length) * 2 * Math.PI;
    points.set(
      a.id,
      printed ? anchors[a.id]! : [50 + 40 * Math.cos(angle), 50 + 40 * Math.sin(angle)],
    );
  });

  const edges = areas.flatMap((a) =>
    a.adjacent.flatMap((id) => {
      const b = areas.find((other) => other.id === id);
      if (!b || (a.id > id && b.adjacent.includes(a.id))) return [];
      const key = a.id + "-" + id;
      const reverse = id + "-" + a.id;
      const via = bends?.[key] ?? bends?.[reverse]?.slice().reverse() ?? [];
      const selected = path.some(
        (from, i) =>
          (from === a.id && path[i + 1] === id) ||
          (from === id && path[i + 1] === a.id && b.adjacent.includes(a.id)),
      );
      return [
        {
          key,
          from: a.id,
          to: id,
          selected,
          teleport: Boolean(a.teleporter && b.teleporter),
          via,
          line: [points.get(a.id)!, ...via, points.get(id)!].map((p) => p.join(",")).join(" "),
        },
      ];
    }),
  );
  // 仪式厅的红毯容易被看成通道。只在板块匹配且双方确实不相邻时标出黑墙。
  const wall =
    room === "room_tile:ruins:01" && !edges.some((edge) => edge.key === "E-F" || edge.key === "F-E")
      ? {
          x: (points.get("E")![0] + points.get("F")![0]) / 2,
          y: (points.get("E")![1] + points.get("F")![1]) / 2,
          note: "E 与 F 之间有黑墙，不能直接移动",
        }
      : undefined;
  return { room, points, edges, wall, strips: room ? strips[room] : undefined };
}
