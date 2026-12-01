import {
  isPyreCard,
  PYRE_IMMUNITIES,
  PYRE_SHUFFLE_IMMUNE,
} from "../../../../../data/src/core/bosses/fanatic/pyre";
import type { GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";

const historicalImmunities = PYRE_IMMUNITIES.filter((kind) => kind !== "debuff");

function withPyreImmunities<T extends MonsterCardView>(cards: readonly T[], historical: boolean) {
  const current = historical ? PYRE_IMMUNITIES : historicalImmunities;
  const next = cards.map((card) => {
    const rules = card.rules;
    if (
      !isPyreCard(card.id) ||
      !rules ||
      rules.shuffleImmune !== (historical && PYRE_SHUFFLE_IMMUNE) ||
      rules.immunities?.length !== current.length ||
      current.some((kind, i) => rules.immunities?.[i] !== kind)
    )
      return card;
    return {
      ...card,
      rules: {
        ...rules,
        immunities: historical ? historicalImmunities : PYRE_IMMUNITIES,
        shuffleImmune: !historical && PYRE_SHUFFLE_IMMUNE,
      },
    };
  });
  return next.every((card, i) => card === cards[i]) ? cards : next;
}

export function withFanaticRules(state: GameState, historical: boolean): GameState {
  if (!historical && (state.battle?.pending || state.trinketChoice)) return state;
  const dungeon = state.dungeon;
  const catalog = dungeon?.battleCatalog;
  const battle = state.battle;
  const dungeonCards = catalog && withPyreImmunities(catalog.monsters, historical);
  const battleCards = battle?.monsters && withPyreImmunities(battle.monsters, historical);
  if (dungeonCards === catalog?.monsters && battleCards === battle?.monsters) return state;
  return {
    ...state,
    ...(dungeon && catalog && dungeonCards
      ? { dungeon: { ...dungeon, battleCatalog: { ...catalog, monsters: dungeonCards } } }
      : {}),
    ...(battle && battleCards ? { battle: { ...battle, monsters: battleCards } } : {}),
  };
}
