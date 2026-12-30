import {
  isPyreCard,
  PYRE_IMMUNITIES,
  PYRE_SHUFFLE_IMMUNE,
} from "../../../../../data/src/core/bosses/fanatic/pyre";
import { replayCatalog } from "../../../shared/core/card-validation";
import type { GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";

const historicalImmunities = PYRE_IMMUNITIES.filter((kind) => kind !== "debuff");

const pyreIndexes = replayCatalog((cards: readonly MonsterCardView[]) =>
  cards.flatMap((card, i) => (isPyreCard(card.id) ? [i] : [])),
);
function withPyreImmunities<T extends MonsterCardView>(cards: readonly T[], historical: boolean) {
  const indexes = pyreIndexes(cards)!;
  const current = historical ? PYRE_IMMUNITIES : historicalImmunities;
  let next: T[] | undefined;
  for (const index of indexes) {
    const card = cards[index]!;
    const rules = card.rules;
    if (
      !rules ||
      rules.shuffleImmune !== (historical && PYRE_SHUFFLE_IMMUNE) ||
      rules.immunities?.length !== current.length ||
      current.some((kind, i) => rules.immunities?.[i] !== kind)
    )
      continue;
    next ??= cards.slice();
    next[index] = {
      ...card,
      rules: {
        ...rules,
        immunities: historical ? historicalImmunities : PYRE_IMMUNITIES,
        shuffleImmune: !historical && PYRE_SHUFFLE_IMMUNE,
      },
    };
  }
  return next ?? cards;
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
