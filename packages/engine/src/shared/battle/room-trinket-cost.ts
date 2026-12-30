import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "./reject-battle-command";
import { triggerBattlePassive } from "./battle-passive";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { removeCasualties } from "../dungeon/encounter-casualties";

/** Stygian 宝箱与秘库先支付两行动及压力。调用方只给存活使用者开启抽牌。 */
export function payRoomTrinketCost(
  state: GameState,
  actorId: string,
  amount: number,
  room: string,
): ApplyResult {
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "房间饰品需要当前英雄回合");
  const passive = triggerBattlePassive(b, state.seed, [actorId], { type: "stress", amount });
  if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
  const pressure = resolveBattlePressure({
    state: {
      ...state,
      battle: {
        ...passive.battle,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    events: [
      ...passive.events,
      {
        type: "roomInteractionResolved",
        actorId,
        message: `${room}：支付2行动和压力 +${amount}`,
      },
    ],
  });
  const refused = pressure.events.find((event) => event.type === "commandRefused");
  if (refused) return rejectBattleCommand(state, refused.message);
  return removeCasualties(pressure, pressureCasualties(b, pressure));
}
