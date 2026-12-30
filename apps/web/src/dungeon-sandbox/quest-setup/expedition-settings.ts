import { expeditionModes } from "../../../../../packages/engine/src/shared/dungeon/expedition-mode";
export const regionNames = { core: "遗迹", weald: "荒野", cove: "海湾", warrens: "兽窟" } as const;

export function modeSummary(mode: keyof typeof expeditionModes) {
  const { gold, rolled, chosen, exploration } = expeditionModes[mode];
  return `起始 ${gold} 金 · 每人掷 ${rolled} 颗补给骰${chosen ? "、自选 " + chosen + " 颗" : ""}，探索掷 ${exploration} 颗。`;
}
