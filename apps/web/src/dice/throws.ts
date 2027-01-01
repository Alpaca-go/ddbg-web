import type { GameEvent, Command, GameState } from "@ddbg/engine";

export const faces = {
  provision: ["wild", "torch", "tool", "food", "potion", "bandage"],
  exploration: ["curio", "rubble", "hunger", "blank", "trap", "darkness"],
  number: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
  death: ["skull", "blank", "blank", "skull", "blank", "blank", "skull", "blank", "blank", "blank"],
};
export type Kind = keyof typeof faces;
export type Throw = {
  kind: Kind;
  title: string;
  values: string[];
  result?: string;
  battle?: { actorId: string; targets: string[] };
};
export function throwsFor(
  command: Command,
  events: readonly GameEvent[],
  state: GameState,
  inBattle = !!state.battle,
) {
  const queue: Throw[] = [];
  if (events.some((e) => e.type === "commandRefused")) return queue;
  const supply = events.flatMap((e) => (e.type === "provisionRolled" ? [e.face] : []));
  if (!inBattle && supply.length)
    queue.push({ kind: "provision", title: "补给骰", values: supply });
  if (command.type === "rollDungeonExploration") {
    const values = state.dungeon?.exploration?.rolls?.map((r) => r.face);
    if (values?.length) queue.push({ kind: "exploration", title: "探索骰", values });
  }
  for (const e of events) {
    if (inBattle && e.type === "provisionRolled") {
      const last = queue.at(-1);
      if (last?.kind === "provision" && last.battle?.actorId === e.actorId)
        last.values.push(e.face);
      else
        queue.push({
          kind: "provision",
          title: "补给骰",
          values: [e.face],
          battle: { actorId: e.actorId, targets: [] },
        });
    }
    if (inBattle && (e.type === "resolveTriggered" || e.type === "resolveTested"))
      queue.push({
        kind: "number",
        title: "意志判定",
        values: [String(e.roll)],
        battle: { actorId: e.entityId, targets: [] },
      });
    if (inBattle && e.type === "heroSkillEmptyAreaResolved" && e.roll !== null)
      queue.push({
        kind: "number",
        title: "英雄判定",
        values: [String(e.roll)],
        battle: { actorId: e.actorId, targets: [] },
      });
    if ("selectionRoll" in e && e.selectionRoll != null)
      queue.push({
        kind: "number",
        title: "怪物选招",
        values: [String(e.selectionRoll)],
        ...(inBattle && { battle: { actorId: e.actorId, targets: [] } }),
      });
    if (
      e.type === "heroSkillResolved" ||
      e.type === "heroSkillTargetsResolved" ||
      e.type === "monsterSkillResolved" ||
      e.type === "monsterSkillTargetsResolved"
    ) {
      if (e.roll == null || e.phase === "afterOwn") continue;
      const rows = "resolutions" in e ? e.resolutions : [e.resolution];
      const result = rows
        .map((r) =>
          r.outcome === "crit"
            ? "暴击"
            : r.outcome === "hit"
              ? "命中"
              : r.outcome === "miss"
                ? "未命中"
                : "",
        )
        .filter(Boolean)
        .join(" · ");
      queue.push({
        kind: "number",
        title: e.type.startsWith("hero") ? "英雄判定" : "怪物判定",
        values: [String(e.roll)],
        result,
        ...(inBattle && { battle: { actorId: e.actorId, targets: rows.map((r) => r.targetId) } }),
      });
    }
    if (e.type === "heroHealthResolved" && e.resolution.face)
      queue.push({
        kind: "death",
        title: "死亡之门",
        values: [e.resolution.face],
        ...(inBattle && { battle: { actorId: e.entityId, targets: [] } }),
        result: e.resolution.deathblow ? "致命一击" : "幸存",
      });
  }
  return queue;
}
