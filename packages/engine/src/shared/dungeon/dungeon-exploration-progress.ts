import { dungeonUpdated as finish } from "./dungeon-result";
import type { ApplyResult } from "../core/command";
import type { drawDungeonCurio as DrawDungeonCurio } from "./dungeon-resolution";
import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";

export const faceLabels = {
  curio: "Curio",
  rubble: "Rubble",
  hunger: "Hunger",
  blank: "空白",
  trap: "Trap",
  darkness: "Stressful Darkness",
};

/** 已完成骰面不会因压力恢复而重掷；只在剩余骰面为空后移动。 */
export function advanceExploration(
  result: ApplyResult,
  drawDungeonCurio: typeof DrawDungeonCurio,
): ApplyResult {
  const d = result.state.dungeon;
  if (!d || d.phase !== "awaitingHazards" || !d.exploration?.rolls || d.pending) return result;
  if (d.pendingCurioDraw && !d.heroes.some((h) => h.dead)) {
    const drawn = drawDungeonCurio(
      result.state,
      d.pendingCurioDraw.rollId,
      d.pendingCurioDraw.optionId,
      d.pendingCurioDraw.keepDrawnCurio,
    );
    return { ...drawn, events: [...result.events, ...drawn.events] };
  }
  let next: ApplyResult;
  if (d.heroes.some((h) => h.dead)) {
    next = finish(
      result.state,
      { ...d, phase: "awaitingReplacement", replacementResume: "exploration" },
      "英雄死亡：等待替换接口，队伍尚未移动",
    );
  } else {
    const remaining = d.exploration.rolls.filter((r) => !r.resolved);
    const first = remaining[0];
    if (first) {
      next = finish(
        result.state,
        {
          ...d,
          decision: d.decision + 1,
          pending: {
            id: `dungeon-die:${d.decision}`,
            prompt: `${first.heroId}：选择自己的探索骰结算先后`,
            options: remaining
              .filter((r) => r.heroId === first.heroId)
              .map((r) => ({ id: r.id, label: `${r.id} · ${faceLabels[r.face]}` })),
          },
        },
        `轮到${first.heroId}结算探索骰`,
      );
    } else {
      const to = d.exploration.to;
      const room = d.rooms.find((r) => r.id === to);
      const cleared = room?.cleared || (room?.kind === "empty" && !d.darkest);
      const forwardCamps = readBasicQuest(d.questDistribution)?.id === "quest:p012";
      next = finish(
        result.state,
        {
          ...d,
          position: to,
          mustLeaveRoomId: undefined,
          pending: null,
          visited: [...new Set([...(d.visited ?? [d.exploration.from]), to])],
          traversedCorridors: [...(d.traversedCorridors ?? []), [d.exploration.from, to]],
          rooms: d.rooms.map((r) =>
            r.id === to ? { ...r, revealed: true, ...(cleared ? { cleared: true } : {}) } : r,
          ),
          phase: !room || cleared ? "ready" : "awaitingRoom",
        },
        cleared
          ? forwardCamps && room?.kind === "empty"
            ? `进入 ${to}：Empty 已清理，保留代币供设营`
            : `进入 ${to}：Empty 自动清理，移除房间代币`
          : room
            ? `进入 ${to}：${d.darkest && room.kind === "empty" ? "挖掘点，等待领取补给和免费休息" : "等待 " + room.kind + " 房间效果，未清理代币"}`
            : `停在灰点 ${to}，下一段须再次探索，不能侦察`,
      );
    }
  }
  return { ...next, events: [...result.events, ...next.events] };
}
