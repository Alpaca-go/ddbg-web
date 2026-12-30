import type { BattleArea } from "./battle";

/** 按已核准板块的传送区域投影邻接。不会触发进入区域的压力结算。 */
export function teleporterLinkedAreaIds(areas: readonly BattleArea[]): readonly string[] {
  return areas
    .filter((area) => area.teleporter)
    .map((area) => area.id)
    .sort();
}

/** 实体边之外，橙星区两两虚拟邻接（不写入 tile.edges）。 */
export function withTeleporterAdjacency(areas: readonly BattleArea[]): readonly BattleArea[] {
  const links = teleporterLinkedAreaIds(areas);
  if (links.length < 2) return areas;
  return areas.map((area) => {
    if (!area.teleporter) return area;
    const adjacent = [
      ...new Set([...area.adjacent, ...links.filter((id) => id !== area.id)]),
    ].sort();
    return adjacent.length === area.adjacent.length &&
      adjacent.every((id, index) => id === area.adjacent[index])
      ? area
      : { ...area, adjacent };
  });
}
