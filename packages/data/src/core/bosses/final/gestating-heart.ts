import type { ApprovedNoAccSkill } from "../../monsters/core-monster-no-acc";

export const GESTATING_HEART = {
  cardId: "monster_large:p019",
  name: "Gestating Heart",
  level: 3,
  abilityPage: 36,
  dodge: 3,
  speed: 0,
  initiativeCards: 1,
  actionsPerRound: 1,
  ichor: { heal: 2, blight: { amount: 2, duration: 3 } },
} as const;

export const GESTATING_HEART_DISPERSION = {
  id: GESTATING_HEART.cardId,
  name: GESTATING_HEART.name,
  level: GESTATING_HEART.level,
  slot: 1,
  skill: "Dispersion",
  rule: { side: "summon", target: null, pool: "darkestDungeon" },
} as const satisfies ApprovedNoAccSkill;
