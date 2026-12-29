const buildings = [
  "survivalist",
  "survivalist",
  "tavern",
  "sanitarium",
  "abbey",
  "graveyard",
  "guild",
  "blacksmith",
  "nomadWagon",
  "nomadWagon",
] as const;
export function caretakerBuilding(roll: number) {
  return Number.isInteger(roll) && roll >= 1 && roll <= 10 ? buildings[roll - 1]! : null;
}
