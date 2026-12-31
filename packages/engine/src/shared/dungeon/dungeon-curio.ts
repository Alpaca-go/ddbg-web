import { rejectDungeonCommand as refuse } from "./dungeon-result";
export { drawDungeonCurio } from "./dungeon-resolution";
import { readDungeonBossThreatScript } from "../../core/bosses/threat-script";
import { stressOnHeroProvisionUseFromBossThreat } from "../../core/bosses/threat-passive";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "./dungeon";
import { replaceConditionQuirk } from "../core/conditions";
import type { ProvisionFace } from "../trinkets/loot";
import { chooseTrinket } from "../trinkets/trinket-acquisition";
import { resolveCurioRows as resolveDungeonCurio } from "./dungeon-resolution";

export { resolveDungeonCurio };

/** Wild 的决定沿用已掷骰，整卡奖励在选择完成后提交一次。 */
export function resolveDungeonCurioProvisionChoice(
  state: GameState,
  face: ProvisionFace,
): ApplyResult {
  const d = state.dungeon!;
  if (d.phase !== "awaitingCurio" || d.curio?.active?.provisionFace !== "wild")
    return refuse(state, "当前没有 Curio Wild 待选决定");
  return resolveDungeonCurio({
    ...state,
    dungeon: {
      ...d,
      pending: null,
      curio: { ...d.curio, active: { ...d.curio.active, provisionFace: face } },
    },
  });
}

export function resolveDungeonConditionChoice(state: GameState, optionId: string): ApplyResult {
  const d = state.dungeon!;
  if (!d.conditions) return refuse(state, "缺少疾病 / 怪癖池");
  const applied = replaceConditionQuirk(d.conditions, d.heroes, optionId);
  if (applied.status === "refused") return refuse(state, applied.reason);
  return resolveDungeonCurio({
    ...state,
    dungeon: { ...d, conditions: applied.pool, heroes: applied.heroes, pending: null },
  });
}

export function resolveDungeonTrinketChoice(state: GameState, optionId: string): ApplyResult {
  const d = state.dungeon!;
  if (!d.trinkets || d.phase !== "awaitingCurio" || !d.curio?.active?.trinketApplied)
    return refuse(state, "当前没有 Curio 饰品待选");
  const chosen = chooseTrinket(d.trinkets, d.heroes, optionId);
  if (chosen.status === "refused") return refuse(state, chosen.reason);
  const result = resolveDungeonCurio({
    ...state,
    dungeon: { ...d, trinkets: chosen.pool, pending: null },
  });
  const label = d.pending?.options.find((o) => o.id === optionId)?.label;
  return label
    ? {
        ...result,
        events: result.events.map((e) =>
          e.type === "dungeonUpdated" && e.report?.kind === "curioEnd"
            ? { ...e, report: { ...e.report, acquisition: label } }
            : e,
        ),
      }
    : result;
}

/** 旧版在火把触发威胁后丢失续接点。只接受同一名英雄、同一颗尚未结算的奇物骰。 */
export function canResumeDrawnCurio(d: DungeonState): boolean {
  const active = d.curio?.active;
  if (
    !active?.protected ||
    active.roomId ||
    d.phase !== "awaitingHazards" ||
    d.pressureSource !== "exploration" ||
    !d.pending
  )
    return false;
  const choice = d.pending;
  const selecting =
    choice.id.startsWith("dungeon-die:") && choice.options.some((o) => o.id === active.rollId);
  const resolving =
    choice.id.startsWith("dungeon-hazard:") && choice.id.endsWith(":" + active.rollId);
  return (
    (selecting || resolving) &&
    d.exploration?.rolls?.some(
      (roll) =>
        !roll.resolved &&
        roll.face === "curio" &&
        roll.id === active.rollId &&
        roll.heroId === active.heroId,
    ) === true
  );
}

/** 仅给真实的探索奇物火把选择加续接标记，不改变其它危险或历史日志。 */
export function protectingCurioRoll(
  d: DungeonState | undefined,
  choiceId: string,
  optionId: string,
): boolean {
  if (
    !d ||
    d.phase !== "awaitingHazards" ||
    d.pending?.id !== choiceId ||
    !choiceId.startsWith("dungeon-hazard:") ||
    !optionId.startsWith("use:")
  )
    return false;
  const threat = readDungeonBossThreatScript(d);
  if (!threat || stressOnHeroProvisionUseFromBossThreat(threat, "torch") <= 0) return false;
  return (
    d.exploration?.rolls?.some(
      (r) => !r.resolved && r.face === "curio" && choiceId.endsWith(":" + r.id),
    ) === true
  );
}
