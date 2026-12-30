import type { ApplyResult, GameState } from "../core/command";
import { settlePressure } from "./dungeon-pressure";
import { applyCurioRows } from "./dungeon-curio-effects";
import { drawCurio } from "./dungeon-curio-draw";
import { advanceExploration } from "./dungeon-exploration-progress";

/** 保留已支付和已结算的部分。各步骤只通过这里继续，不直接反向调用上层命令。 */
export type DungeonFlow = {
  readonly pressure: (state: GameState) => ApplyResult;
  readonly curio: (state: GameState) => ApplyResult;
  readonly exploration: (result: ApplyResult) => ApplyResult;
};

const flow: DungeonFlow = {
  pressure: resolveDungeonPressure,
  curio: resolveCurioRows,
  exploration: continueDungeonExploration,
};

export function resolveDungeonPressure(
  state: GameState,
  options?: { readonly settleOnly?: true },
): ApplyResult {
  return settlePressure(flow, state, options);
}

export function resolveCurioRows(state: GameState): ApplyResult {
  return applyCurioRows(flow, state);
}

export function drawDungeonCurio(
  state: GameState,
  rollId: string,
  optionId: string,
  keepDrawnCurio = false,
): ApplyResult {
  return drawCurio(flow, state, rollId, optionId, keepDrawnCurio);
}

export function continueDungeonExploration(result: ApplyResult): ApplyResult {
  return advanceExploration(result, drawDungeonCurio);
}
