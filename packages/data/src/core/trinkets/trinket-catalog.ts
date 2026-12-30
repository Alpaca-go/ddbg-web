import cards from "./approved-trinket-catalog";

function freezeCardData(value: unknown) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeCardData);
    Object.freeze(value);
  }
}

/** 入场、村庄、升幕和战利品共享静态卡面。牌堆、持有与翻面状态始终属于各局。 */
freezeCardData(cards);
export const coreTrinkets: Readonly<typeof cards> = cards;
