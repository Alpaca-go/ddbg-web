/** 规格 §16 的基础数值。事件、任务与侦察修正仍在各自的结算窗口处理。 */
export const expeditionModes = {
  radiant: { gold: 20, rolled: 1, chosen: 1, exploration: 1 },
  standard: { gold: 10, rolled: 2, chosen: 0, exploration: 2 },
  stygian: { gold: 0, rolled: 2, chosen: 0, exploration: 2 },
} as const;

export function startingGoldForMode(mode: keyof typeof expeditionModes): number {
  return expeditionModes[mode].gold;
}
