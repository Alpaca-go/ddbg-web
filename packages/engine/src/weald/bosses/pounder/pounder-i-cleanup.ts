import type { ApplyResult } from "../../../shared/core/command";
import { WEALD_POUNDER_I_CONTENT as content } from "./pounder-i-content";
import { readPounderRuntimeContext } from "./pounder-runtime-context";

/** 核心盒 I 级 Brigand 系列怪物卡 ID（由 pounder-i-content.test.ts 守卫不与核心目录漂移）。 */
export const CORE_BRIGAND_LEVEL_1_CARD_IDS = [
  "monster_medium:p024",
  "monster_medium:p027",
  "monster_medium:p030",
  "monster_large:p002",
] as const;

/** 核心盒全部等级 Brigand 系列怪物卡 ID（含 III 级 Raider / Hunter）。 */
export const CORE_BRIGAND_ALL_CARD_IDS = [
  ...CORE_BRIGAND_LEVEL_1_CARD_IDS,
  "monster_medium:p056",
  "monster_medium:p059",
] as const;

// W4：按真实卡名与等级识别 Brigands，不按 Human 类型扩大清场范围。
const brigands = new Set<string>([content.faces[1].rawId, ...CORE_BRIGAND_LEVEL_1_CARD_IDS]);

/** W4／R-258：本体刚被击败时，其余 Brigands 走已有移出与姿态补位流程。 */
export function clearPounderIBrigands(result: ApplyResult, ids: readonly string[]) {
  const b = result.state.battle;
  const d = result.state.dungeon;
  const context = readPounderRuntimeContext(result.state);
  if (
    !b ||
    !d?.pounderDungeonThreats ||
    !d.pounderHamletThreats ||
    d.roomCards?.active?.tileId !== content.tile.id ||
    !context ||
    !b.entities.some(
      (e) =>
        e.side === "monster" &&
        e.monsterCardId === context.pounderCardId &&
        e.dead &&
        ids.includes(e.id),
    )
  )
    return { result, ids };
  const actualBrigands =
    context.level === 1
      ? brigands
      : new Set<string>([context.matchmanCardId, ...CORE_BRIGAND_ALL_CARD_IDS]);
  const removed = b.entities.filter(
    (e) => e.side === "monster" && !e.dead && actualBrigands.has(e.monsterCardId!),
  );
  return {
    ids: [...ids, ...removed.map((e) => e.id)],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...b,
          entities: b.entities.map((e) => (removed.includes(e) ? { ...e, dead: true } : e)),
        },
      },
    },
  };
}
