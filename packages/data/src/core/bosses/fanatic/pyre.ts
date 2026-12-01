/** 核心大型怪物 FRONT p011–013。 */
export const PYRE_CARD_IDS = [
  "monster_large:p011",
  "monster_large:p012",
  "monster_large:p013",
] as const;

export const PYRE_ACTIONS_PER_ROUND = 1;
export const PYRE_DODGE = 0;
export const PYRE_IMMUNITIES = ["stun", "blight", "bleed", "debuff"] as const;
export const PYRE_SHUFFLE_IMMUNE = true;
export const PYRE_START_STANCE = "ranged";
export const PYRE_STANCE_SLOTS = 2;

export const BURN_THE_HERETIC = {
  name: "Burn the Heretic",
  slot: 1,
  target: "Closest",
  range: 0,
  heroTargets: 1,
  damage: 99,
} as const;

export function isPyreCard(id: string | undefined): boolean {
  return PYRE_CARD_IDS.some((cardId) => cardId === id);
}
