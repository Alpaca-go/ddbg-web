import type { ApplyResult, GameState } from "../../shared/core/command";
import { rejectBattleCommand } from "../../shared/battle/battle";
import { prepareDungeonBattle } from "../../shared/dungeon/dungeon-battle-preparation";
import { prepareDungeonMonsters } from "../../shared/dungeon/dungeon-monsters";
import { startDungeonBattle } from "../../shared/dungeon/dungeon-battle";
import { applyEncounterCommand } from "../../shared/dungeon/encounter";
import { canBaitSwineSkiver } from "./p008-bait-them-out";

export function baitSwineSkiver(state: GameState): ApplyResult {
  if (!canBaitSwineSkiver(state))
    return rejectBattleCommand(state, "须在可行动的空房中消耗 1 份食物诱敌");
  const dungeon = state.dungeon!;
  const setup = dungeon.explorationSetup!;
  const food = setup.provisions.find(({ face }) => face === "food")!;
  let result: ApplyResult = {
    state: {
      ...state,
      dungeon: {
        ...dungeon,
        phase: "awaitingRoom",
        baitThemOutRoomId: dungeon.position,
        explorationSetup: {
          ...setup,
          provisions: setup.provisions.filter(({ id }) => id !== food.id),
        },
      },
    },
    events: [{ type: "dungeonUpdated", message: "Bait Them Out：消耗 1 份食物诱敌" }],
  };
  for (const step of [
    prepareDungeonBattle,
    prepareDungeonMonsters,
    startDungeonBattle,
    (game: GameState) => applyEncounterCommand(game, { type: "startBattle" }),
  ]) {
    const next = step(result.state);
    if (next.events.some(({ type }) => type === "commandRefused"))
      return { state, events: next.events };
    result = { ...next, events: [...result.events, ...next.events] };
  }
  return result;
}
