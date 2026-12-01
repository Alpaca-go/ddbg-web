import {
  BONE_DEFENDER_MONSTER_ID,
  MAGGOT_MONSTER_ID,
  coreOrdinaryMonsterHeader,
} from "../../../../data/src/core/monsters/core-ordinary-monster-headers";
import { verifiedMonsterProtection } from "../../../../data/src/core/monsters/verified-monster-protection.build";
import type { GameState } from "../../shared/core/command";

const maggotLife = coreOrdinaryMonsterHeader(MAGGOT_MONSTER_ID)!.life;
const boneDefenderProtection = verifiedMonsterProtection.find(
  ({ id }) => id === BONE_DEFENDER_MONSTER_ID,
)!.value;
const historicalMaggotLife = 1;

/** 目录用于后续部署。已经实例化的战斗和状态继续使用入场时的属性。 */
export function withCoreMonsterHeaderRules(state: GameState, historical: boolean): GameState {
  const dungeon = state.dungeon;
  const catalog = dungeon?.battleCatalog;
  if (!dungeon || !catalog) return state;
  const monsters = catalog.monsters.map((card) => {
    if (card.id === MAGGOT_MONSTER_ID) {
      const expected = historical ? maggotLife : historicalMaggotLife;
      if (card.life === expected)
        return { ...card, life: historical ? historicalMaggotLife : maggotLife };
    }
    if (card.id === BONE_DEFENDER_MONSTER_ID) {
      if (!historical && !Object.hasOwn(card, "innateProtection"))
        return { ...card, innateProtection: boneDefenderProtection };
      if (historical && card.innateProtection === boneDefenderProtection) {
        const { innateProtection: _approved, ...previous } = card;
        void _approved;
        return previous;
      }
    }
    return card;
  });
  return monsters.every((card, index) => card === catalog.monsters[index])
    ? state
    : { ...state, dungeon: { ...dungeon, battleCatalog: { ...catalog, monsters } } };
}
