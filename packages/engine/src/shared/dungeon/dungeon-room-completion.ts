import { rejectDungeonCommand as refuse, dungeonUpdated as finish } from "./dungeon-result";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { triggerDungeonPassive } from "./dungeon-passive";

/** Dark 永不清理；光照已降低，意志恢复只完成这次房间入口。 */
export function completeDungeonDarkRoom(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const active = d.roomResolution;
  if (
    !active ||
    active.kind !== "dark" ||
    active.completed ||
    active.roomId !== d.position ||
    d.phase !== "awaitingRoom" ||
    (!d.heroes.some((h) => h.dead) && d.heroes.some((h) => h.stress === 10))
  )
    return refuse(state, "Dark 房间续接状态无效，保持停点");
  return finish(
    state,
    {
      ...d,
      pending: null,
      phase: d.heroes.some((h) => h.dead) ? "awaitingReplacement" : "ready",
      ...(d.heroes.some((h) => h.dead) ? { replacementResume: "ready" as const } : {}),
      roomResolution: { ...active, completed: true },
    },
    `Dark ${d.position} 已结算，保留代币；下次进入仍降低光照`,
  );
}

/** 各英雄各付自己的分配；恢复时已完成者不再进入选项。 */
export function continueDungeonTrap(state: GameState): ApplyResult {
  let d = state.dungeon!;
  let active = d.roomResolution;
  if (!active || active.completed || active.roomId !== d.position || d.phase !== "awaitingRoom")
    return refuse(state, "Trap 房间续接状态无效，保持停点");
  const events: GameEvent[] = [];
  const emit = (dungeon: DungeonState, message: string): ApplyResult => {
    const result = finish(state, dungeon, message);
    return { ...result, events: [...events, ...result.events] };
  };
  if (active.pendingAllocation) {
    const allocation = active.pendingAllocation;
    const hero = d.heroes.find((h) => h.id === allocation.heroId);
    if (
      !hero ||
      active.resolvedHeroIds.includes(hero.id) ||
      !Number.isInteger(allocation.wounds) ||
      allocation.wounds < 0 ||
      allocation.wounds > active.dungeonLevel ||
      (!hero.dead && hero.stress === 10)
    )
      return refuse(state, "Trap 分配续接无效，伤口尚未支付");
    if (!hero.dead && allocation.wounds > 0) {
      const health = triggerDungeonPassive(d, state.seed, [hero.id], {
        type: "stress",
        amount: 0,
        woundAmounts: [allocation.wounds],
      });
      if (health.status === "refused") return refuse(state, health.reason);
      d = health.dungeon;
      events.push(...health.events);
    }
    const { pendingAllocation: _settled, ...remainingResolution } = active;
    void _settled;
    active = { ...remainingResolution, resolvedHeroIds: [...active.resolvedHeroIds, hero.id] };
    d = { ...d, pending: null, roomResolution: active };
    events.push({
      type: "dungeonUpdated",
      message: hero.dead
        ? `${hero.id} 已死亡，取消 Trap 剩余伤口`
        : `${hero.id} Trap 压力后伤口已结算`,
    });
  }
  if (d.heroes.some((h) => h.dead))
    return emit(
      { ...d, pending: null, phase: "awaitingReplacement", replacementResume: "trap" },
      `Trap 已记录死亡：队伍在 ${d.position}，等待替换接口；不推定任务 / 战役结果`,
    );
  const remaining = d.heroes.filter((h) => !active.resolvedHeroIds.includes(h.id));
  if (!remaining.length)
    return emit(
      { ...d, pending: null, phase: "ready", roomResolution: { ...active, completed: true } },
      `Trap ${d.position} 全员结算完成，保留代币；下次进入仍需结算`,
    );
  const pending = {
    id: `dungeon-trap-hero:${d.decision}`,
    prompt: `Trap ${d.position}：选择尚未分配的英雄，每人总计 ${active.dungeonLevel} 点`,
    options: remaining.map((h) => ({
      id: h.id,
      label: `${h.id}：分配陷阱房 ${active.dungeonLevel} 点`,
    })),
  };
  return emit({ ...d, decision: d.decision + 1, pending }, "等待英雄分配伤口 / 压力");
}

/** 压力恢复只完成已支付的返回，不重扣、不送侦察揭示或减骰。 */
export function completeDungeonBacktrack(state: GameState): ApplyResult {
  const d = state.dungeon!;
  if (!d.backtracking || d.position !== d.backtracking.from)
    return refuse(state, "缺失返回续接位置，保持停点");
  const to = d.backtracking.to;
  const node = d.layout.nodes.find((n) => n.id === to);
  if (!node || node.kind === "unresolved") return refuse(state, "返回节点缺失或未核实");
  const room = node.kind === "room" ? d.rooms.find((r) => r.id === to) : undefined;
  if (node.kind === "room" && !room) return refuse(state, "返回房间代币记录缺失");
  const cleared = !!room && (room.cleared || (room.kind === "empty" && !d.darkest));
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        position: to,
        mustLeaveRoomId: undefined,
        phase: !room || cleared ? "ready" : "awaitingRoom",
        pending: null,
        backtracking: null,
        visited: [...new Set([...(d.visited ?? []), to])],
        rooms: d.rooms.map((r) =>
          r.id === to ? { ...r, revealed: true, ...(cleared ? { cleared: true } : {}) } : r,
        ),
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: !room
          ? `已返回 ${to}：${node.kind === "start" ? "起点" : "灰点"}；本边压力已支付，无房间效果`
          : cleared
            ? `已返回 ${to}：无房间代币，不重复发奖励；侦察减骰仍留给下一次探索`
            : `已返回 ${to}：${d.darkest && room!.kind === "empty" ? "挖掘点，等待领取补给和免费休息" : "等待 " + room!.kind + " 房间效果，未清理代币"}`,
      },
    ],
  };
}
