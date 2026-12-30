import { rejectDungeonCommand as refuse, dungeonUpdated as finish } from "./dungeon-result";
import { resolveExcavation } from "../../core/quests/darkest-excavation";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { triggerDungeonPassive } from "./dungeon-passive";
import { resolveDungeonPressure } from "./dungeon-resolution";
import { changeDungeonLight, settleDungeonLight } from "./dungeon-light";
import { beginDungeonCurioRoom } from "./dungeon-curio-room";
import { beginDungeonObjectiveRoom } from "./dungeon-objective";
import { readObjectiveRecoveryActions } from "./objective-recovery";
import { continueDungeonTrap } from "./dungeon-room-completion";
export { completeDungeonDarkRoom, continueDungeonTrap } from "./dungeon-room-completion";

/** 旧版补人后可以离开还未取物的目标房。仅当从未支付过行动时，允许在另一间房开始新的结算。
 * 原目标保持未清理，不给奖励，也不能用它跳过当前房间的分配。 */
function untouchedObjectiveElsewhere(d: DungeonState) {
  const prior = d.roomResolution;
  return (
    prior?.kind === "objective" &&
    !prior.completed &&
    prior.roomId !== d.position &&
    prior.resolvedHeroIds.length === 0 &&
    !prior.pendingAllocation &&
    prior.actionsRemaining !== undefined &&
    prior.actionsRemaining === readObjectiveRecoveryActions(d) &&
    d.rooms.some(
      (room) =>
        room.id === prior.roomId && room.revealed && room.kind === "objective" && !room.cleared,
    )
  );
}

/** 房间效果不掷攻击骰，也没有 Tool 抵消选项。 */
export function beginDungeonRoom(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const room = d.rooms.find((r) => r.id === d.position);
  if (d.darkest && room?.kind === "empty" && !room.cleared) return resolveExcavation(state);
  if (room?.kind === "curio") return beginDungeonCurioRoom(state);
  if (room?.kind === "objective" && !room.cleared) return beginDungeonObjectiveRoom(state);
  if (
    d.phase !== "awaitingRoom" ||
    d.pending ||
    (d.roomResolution && !d.roomResolution.completed && !untouchedObjectiveElsewhere(d))
  )
    return refuse(state, "当前房间没有可开始的结算；不能重启已有分配");
  if (room?.kind === "dark" && !room.cleared) {
    if (!d.explorationSetup) return refuse(state, "Dark 房间缺少光照配置");
    const changed = changeDungeonLight(
      {
        ...state,
        dungeon: {
          ...d,
          pressureSource: "room",
          roomResolution: {
            kind: "dark",
            roomId: room.id,
            dungeonLevel: d.explorationSetup.dungeonLevel,
            resolvedHeroIds: [],
            completed: false,
          },
        },
      },
      Math.max(0, d.explorationSetup.light - 1),
    );
    return settleDungeonLight(changed);
  }
  if (room?.kind !== "trap" || room.cleared) return refuse(state, "本切片仅接未清理的 Trap 房间");
  const level = d.explorationSetup?.dungeonLevel;
  if (
    !Number.isInteger(level) ||
    level! < 1 ||
    level! > 3 ||
    !Number.isInteger(d.explorationSetup?.light) ||
    d.explorationSetup!.light < 0 ||
    d.explorationSetup!.light > 5 ||
    d.heroes.some(
      (h) =>
        h.dead ||
        h.attributesVerified !== true ||
        !Number.isInteger(h.life) ||
        h.life! < 1 ||
        !Number.isInteger(h.wounds) ||
        h.wounds! < 0 ||
        h.wounds! > h.life! ||
        !Number.isInteger(h.stress) ||
        h.stress < 0 ||
        h.stress > 9,
    )
  )
    return refuse(state, "需要已核实 Life / 伤口 / 压力、DL 1–3 与光照 0–5");
  return continueDungeonTrap({
    ...state,
    dungeon: {
      ...d,
      roomResolution: {
        roomId: room.id,
        dungeonLevel: level!,
        resolvedHeroIds: [],
        completed: false,
      },
      pressureSource: "room",
    },
  });
}

export function chooseDungeonTrap(
  state: GameState,
  command: { readonly type: "resolveChoice"; readonly choiceId: string; readonly optionId: string },
): ApplyResult {
  const d = state.dungeon!;
  const active = d.roomResolution;
  const pending = d.pending;
  if (
    d.phase !== "awaitingRoom" ||
    !active ||
    active.completed ||
    active.roomId !== d.position ||
    !pending ||
    command.choiceId !== pending.id ||
    !pending.options.some((o) => o.id === command.optionId)
  )
    return refuse(state, "Trap 分配不存在、已过期或当前不可结算");
  if (pending.id.startsWith("dungeon-trap-hero:")) {
    const hero = d.heroes.find((h) => h.id === command.optionId);
    if (!hero || hero.dead || active.resolvedHeroIds.includes(hero.id))
      return refuse(state, "英雄已结算或无效");
    const options = Array.from({ length: active.dungeonLevel + 1 }, (_, wounds) => ({
      id: String(wounds),
      label: `${wounds} 伤口 + ${active.dungeonLevel - wounds} 压力`,
    }));
    return finish(
      state,
      {
        ...d,
        decision: d.decision + 1,
        pending: {
          id: `dungeon-trap-split:${d.decision}`,
          actorId: hero.id,
          prompt: `${hero.id}：自行分配总计 ${active.dungeonLevel} 点，Tool 不能抵消`,
          options,
        },
      },
      "尚未支付伤口 / 压力",
    );
  }
  const hero = d.heroes.find((h) => h.id === pending.actorId);
  const wounds = Number(command.optionId);
  const stress = active.dungeonLevel - wounds;
  if (
    !pending.id.startsWith("dungeon-trap-split:") ||
    !hero ||
    hero.dead ||
    active.resolvedHeroIds.includes(hero.id) ||
    !Number.isInteger(wounds) ||
    wounds < 0 ||
    stress < 0 ||
    !Number.isInteger(hero.stress) ||
    hero.stress < 0 ||
    hero.stress > 9
  )
    return refuse(state, "Trap 分配数值 / 英雄无效");
  let changed = d;
  const message = `${hero.id}：Trap 承受 ${wounds} 伤口 + ${stress} 压力`;
  if (wounds > 0 && hero.attributesVerified !== true) return refuse(state, "英雄生命尚未核实");
  const passive = triggerDungeonPassive(changed, state.seed, [hero.id], {
    type: "stress",
    amount: stress,
  });
  if (passive.status === "refused") return refuse(state, passive.reason);
  changed = {
    ...passive.dungeon,
    pending: null,
    roomResolution: { ...active, pendingAllocation: { heroId: hero.id, wounds } },
  };
  const next = changed.heroes.some((h) => !h.dead && h.stress === 10)
    ? resolveDungeonPressure({
        ...state,
        dungeon: { ...changed, phase: "blockedPressure", pressureSource: "room" },
      })
    : continueDungeonTrap({ ...state, dungeon: changed });
  return {
    ...next,
    events: [{ type: "dungeonUpdated", message }, ...passive.events, ...next.events],
  };
}
