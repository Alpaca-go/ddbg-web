import type { DungeonFlow } from "../../shared/dungeon/dungeon-resolution";
import { readDungeonBossThreatScript } from "./threat-script";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { passiveStress } from "../../shared/core/passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { triggerDungeonPassive } from "../../shared/dungeon/dungeon-passive";
import { stressOnHeroProvisionUseFromBossThreat } from "./threat-passive";

export function applyStressToHeroes(
  flow: Pick<DungeonFlow, "curio" | "pressure">,
  state: GameState,
  heroIds: readonly string[],
  amount: number,
  pressureSource: DungeonState["pressureSource"],
  message: string,
): ApplyResult {
  if (amount <= 0 || !heroIds.length) {
    return { state, events: [] };
  }
  let d = state.dungeon!;
  const passive = triggerDungeonPassive(d, state.seed, heroIds, { type: "stress", amount });
  if (passive.status === "refused") {
    return { state, events: [{ type: "commandRefused", message: passive.reason }] };
  }
  d = passive.dungeon;
  const events = [...passive.events, { type: "dungeonUpdated" as const, message }];
  if (d.heroes.some((h) => h.dead)) {
    if (d.curio?.active && d.heroes.find((h) => h.id === d.curio?.active?.heroId)?.dead) {
      const cancelled = flow.curio({ ...state, dungeon: d });
      return { ...cancelled, events: [...events, ...cancelled.events] };
    }
    const resume =
      (pressureSource === "curioProvision" || d.phase === "awaitingCurio") && d.curio?.active
        ? ("curio" as const)
        : d.phase === "awaitingHazards" && d.exploration
          ? ("exploration" as const)
          : ("ready" as const);
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          phase: "awaitingReplacement",
          pending: null,
          replacementResume: resume,
        },
      },
      events: [
        ...events,
        { type: "dungeonUpdated", message: "Boss 威胁压力导致死亡，等待英雄替换" },
      ],
    };
  }
  if (d.heroes.some((h) => h.stress === 10)) {
    const source =
      pressureSource ??
      (d.phase === "awaitingCurio"
        ? "curioProvision"
        : d.phase === "awaitingHazards" && d.exploration
          ? "exploration"
          : "provision");
    const resolved = flow.pressure({
      ...state,
      dungeon: { ...d, phase: "blockedPressure", pressureSource: source },
    });
    return { ...resolved, events: [...events, ...resolved.events] };
  }
  return { state: { ...state, dungeon: d }, events };
}

/** 英雄消耗一颗补给（探索 / 战斗）时的额外压力。 */
export function applyProvisionThreat(
  flow: Pick<DungeonFlow, "curio" | "pressure">,
  state: GameState,
  heroId: string,
  provision?: string,
  keepDrawnCurio = false,
): ApplyResult {
  if (state.battle) return applyBossThreatStressOnBattleProvisionUse(state, heroId, provision);
  const d = state.dungeon;
  if (!d) return { state, events: [] };
  const script = readDungeonBossThreatScript(d);
  if (!script) return { state, events: [] };
  const delta = stressOnHeroProvisionUseFromBossThreat(script, provision);
  return applyStressToHeroes(
    flow,
    state,
    [heroId],
    delta,
    keepDrawnCurio && d.phase === "awaitingCurio" && d.curio?.active
      ? "curioProvision"
      : (d.pressureSource ?? "provision"),
    `迫近威胁：${heroId} 使用补给压力 +${delta}（${script.displayName}）`,
  );
}

/** 战斗内使用补给时的 Hag 等威胁压力（更新 battle.entities）。 */
export function applyBossThreatStressOnBattleProvisionUse(
  state: GameState,
  heroId: string,
  provision?: string,
): ApplyResult {
  const d = state.dungeon;
  const battle = state.battle;
  if (!d || !battle) return { state, events: [] };
  const script = readDungeonBossThreatScript(d);
  if (!script) return { state, events: [] };
  const delta = stressOnHeroProvisionUseFromBossThreat(script, provision);
  if (delta <= 0) return { state, events: [] };
  const entity = battle.entities.find((e) => e.id === heroId && e.side === "hero" && !e.dead);
  if (!entity || entity.stress === undefined) {
    return {
      state,
      events: [{ type: "commandRefused", message: "战斗补给威胁压力缺有效英雄压力" }],
    };
  }
  const next = {
    ...state,
    battle: {
      ...battle,
      entities: battle.entities.map((e) =>
        e.id === heroId
          ? {
              ...e,
              stress: Math.max(
                0,
                Math.min(10, e.stress! + passiveStress(e, delta, battle.light).amount),
              ),
            }
          : e,
      ),
    },
  };
  const pressure = resolveBattlePressure({ state: next, events: [] });
  return {
    ...pressure,
    events: [
      ...pressure.events,
      {
        type: "dungeonUpdated",
        message: `迫近威胁：${heroId} 战斗中使用补给压力 +${delta}（${script.displayName}）`,
      },
    ],
  };
}
