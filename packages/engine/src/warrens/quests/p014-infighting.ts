import { infightingQuest } from "../../../../data/src/warrens/quests/p014-infighting";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { SpawnCard } from "../../shared/core/spawn";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { warrensLevelThreeLair, warrensLevelThreeQuestActive } from "./higher-lair";

export const INFIGHTING_REVEAL_OPTION = "reveal:";

export function infightingActive(d: DungeonState) {
  return warrensLevelThreeQuestActive(d, infightingQuest.id);
}

export function infightingLair(d: DungeonState | undefined) {
  return warrensLevelThreeLair(d, infightingQuest.id);
}

export function infightingRevealOptions(d: DungeonState, routes: readonly string[]) {
  if (!infightingActive(d)) return [];
  return d.rooms
    .filter(({ id, revealed }) => !revealed && routes.includes(id))
    .map(({ id }) => ({ id: `${INFIGHTING_REVEAL_OPTION}${id}`, label: `揭示相邻房间 ${id}` }));
}

export function infightingSkiver(deck: readonly SpawnCard[]) {
  return deck.find(({ cardId }) => cardId === infightingQuest.lairMonsterCardId);
}

export function applyInfightingInitiative(result: ApplyResult): ApplyResult {
  const battle = result.state.battle;
  const encounter = battle?.encounter;
  if (!battle || !encounter || encounter.round !== 1 || !infightingLair(result.state.dungeon))
    return result;
  const deck = [
    ...encounter.deck.filter((side) => side === "hero"),
    ...encounter.deck.filter((side) => side === "monster"),
  ];
  return {
    ...result,
    state: { ...result.state, battle: { ...battle, encounter: { ...encounter, deck } } },
    events: [
      ...result.events,
      { type: "dungeonUpdated", message: "Infighting：巢穴首轮英雄先攻置顶" },
    ],
  };
}
