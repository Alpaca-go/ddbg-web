import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function endTurnPutridCellar(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  const area = battle.areas.find((a) => a.id === actor?.areaId);
  if (actor?.side !== "hero" || actor.dead || !area?.warrensInfectiousMucus) return null;
  const stygian = !!readWarrensStygianRule(state.dungeon, "infectiousMucus");
  const pool = (stygian ? battle.provisions : state.dungeon?.explorationSetup?.provisions) ?? [];
  if (!pool.length) return { state, events: [...events] };
  const [dropped, ...rest] = pool;
  if (!state.dungeon?.explorationSetup) return { state, events: [...events] };
  return {
    state: {
      ...state,
      ...(stygian ? { battle: { ...battle, provisions: rest } } : {}),
      dungeon: {
        ...state.dungeon,
        explorationSetup: {
          ...state.dungeon.explorationSetup,
          provisions: rest,
        },
      },
    },
    events: [
      ...events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensInfectiousMucus",
        message: `Infectious Mucus：弃 1 份补给（${dropped!.face}）`,
      },
    ],
  };
}
