export const ANCESTOR_FIRST_FORM = {
  cardId: "monster_medium:p105",
  abilityPage: 34,
  abilityName: "Ancestor 1st Form",
  initiativeCards: 4,
  actionsPerRound: "special",
} as const;

export const ANCESTOR_REFLECTIONS = {
  perfect: "monster_medium:p106",
  imperfect: "monster_medium:p109",
  imperfectDeathWounds: 10,
} as const;

export const ANCESTOR_STARTING_REFLECTIONS = [
  ANCESTOR_REFLECTIONS.perfect,
  ANCESTOR_REFLECTIONS.imperfect,
  ANCESTOR_REFLECTIONS.perfect,
] as const;
