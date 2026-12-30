import type { BattleEntity } from "../../../shared/battle/battle";

/** 存档使用的区域棋子目录 ID。 */
export const ABSOLUTE_NOTHINGNESS_MONSTER_CARD_ID = "support:absolute_nothingness" as const;

export function isAbsoluteNothingnessMonsterCardId(
  cardId: string | undefined,
): cardId is typeof ABSOLUTE_NOTHINGNESS_MONSTER_CARD_ID {
  return cardId === ABSOLUTE_NOTHINGNESS_MONSTER_CARD_ID;
}

export function isAbsoluteNothingnessEntity(entity: BattleEntity): boolean {
  return entity.side === "monster" && isAbsoluteNothingnessMonsterCardId(entity.monsterCardId);
}
