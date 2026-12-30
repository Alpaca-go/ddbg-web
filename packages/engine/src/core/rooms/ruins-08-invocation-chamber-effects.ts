import { rejectBattleCommand } from "../../shared/battle/battle";
import type { BattleState } from "../../shared/battle/battle";
import type { ApplyResult } from "../../shared/core/command";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { pressureCasualties, resolveBattlePressure } from "../../shared/core/pressure";

/** 本轮最后一只存活且未行动的怪物；Step 1 仍由先攻入口完整处理。 */
export function isInvokingMonster(battle: BattleState, actorId: string): boolean {
  const encounter = battle.encounter;
  return (
    !!encounter &&
    encounter.turn.type === "monster" &&
    encounter.turn.actorId === actorId &&
    battle.areas.some((area) => area.invokerGoal) &&
    battle.entities.some(
      (entity) => entity.id === actorId && entity.side === "monster" && !entity.dead,
    ) &&
    !battle.entities.some(
      (entity) =>
        entity.side === "monster" &&
        !entity.dead &&
        entity.id !== actorId &&
        !encounter.actedIds.includes(entity.id),
    )
  );
}

/** 轮末红星有怪物时，每名存活英雄各一次压力事件，不按怪物数倍增。 */
export function endRoundInvocation(result: ApplyResult): ApplyResult {
  const initial = result.state.battle!;
  const area = initial.areas.find(
    (area) =>
      area.invokingAbyss &&
      initial.entities.some(
        (entity) => entity.side === "monster" && !entity.dead && entity.areaId === area.id,
      ),
  );
  if (!area) return result;
  const amount = area.invokingAbyssStress ?? 2;
  for (const id of initial.entities
    .filter((entity) => entity.side === "hero" && !entity.dead)
    .map((entity) => entity.id)) {
    const before = result.state.battle!;
    const paid = triggerBattlePassive(before, result.state.seed, [id], {
      type: "stress",
      amount,
    });
    if (paid.status === "refused") return rejectBattleCommand(result.state, paid.reason);
    const pressure = resolveBattlePressure({
      state: { ...result.state, battle: paid.battle },
      events: [
        ...result.events,
        ...paid.events,
        {
          type: "areaStressResolved",
          actorId: id,
          message: `Invoking Abyss：轮末红星有怪物，压力 +${amount}`,
        },
      ],
    });
    if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
    result = removeCasualties(pressure, pressureCasualties(before, pressure));
    const ended = endAfterCasualties(result);
    if (ended) return ended;
  }
  return result;
}
