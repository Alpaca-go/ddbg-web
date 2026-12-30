import { rejectBattleCommand } from "../../shared/battle/reject-battle-command";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";

export {
  teleporterLinkedAreaIds,
  withTeleporterAdjacency,
} from "../../shared/battle/teleporter-adjacency";

/**
 * 英雄进入、经过或停在橙星区均触发压力 +1，离开起点时不触发；
 * 包含 `moveHero`、技能位移、怪物 Push/Pull 与挤占位移；经过多个或多次经过时每次分别触发。
 */
export function applyHeroTeleporterMoveStress(
  state: GameState,
  actorId: string,
  path: readonly string[],
  priorEvents: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle;
  if (!battle || !path.length) return { state, events: [...priorEvents] };
  const actor = battle.entities.find((entry) => entry.id === actorId);
  if (!actor || actor.side !== "hero" || actor.dead) return { state, events: [...priorEvents] };

  const through = path.flatMap((id) =>
    battle.areas.filter((area) => area.id === id && area.teleporter),
  );
  if (!through.length) return { state, events: [...priorEvents] };

  let result: ApplyResult = { state, events: [...priorEvents] };
  for (const area of through) {
    const live = result.state.battle!;
    const hero = live.entities.find((entry) => entry.id === actorId)!;
    if (hero.dead) break;
    if (!Number.isSafeInteger(hero.stress) || hero.stress! < 0 || hero.stress! > 10)
      return rejectBattleCommand(result.state, "Teleporters 压力需要已知英雄压力");
    const amount = area.teleporterStress ?? 1;
    const passive = triggerBattlePassive(live, result.state.seed, [actorId], {
      type: "stress",
      amount,
    });
    if (passive.status === "refused") return rejectBattleCommand(result.state, passive.reason);
    const pressure = resolveBattlePressure({
      state: { ...result.state, battle: passive.battle },
      events: [
        ...result.events,
        ...passive.events,
        {
          type: "areaStressResolved",
          actorId,
          message: `Teleporters：英雄穿过橙星区 ${area.id} 压力 +${amount}`,
        },
      ],
    });
    if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
    result = removeCasualties(pressure, newlyDefeatedIds(live, pressure.state.battle!.entities));
    const ended = endAfterCasualties(result);
    if (ended) return ended;
  }
  return result;
}
