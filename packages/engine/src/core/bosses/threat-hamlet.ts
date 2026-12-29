import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  resolveHeroHealth,
  resolveSeededHeroHealth,
  type HeroHealthEffect,
  type HeroHealthResolution,
} from "../heroes/hero-health";
import { runBossHook } from "./hooks";
import { readActiveBossThreatScript } from "./threat-script";
import {
  creepingSicknessWoundsPerUnvisitedBuildingFromBossThreat,
  sanitariumHealLifeDeltaFromBossThreat,
  tavernStressRecoveryDeltaFromBossThreat,
} from "./threat-passive";

/** 与看守人 d10 表一致的唯一建筑 id（Creeping Sickness I）。 */
export const CREEPING_SICKNESS_HAMLET_BUILDINGS = [
  "survivalist",
  "tavern",
  "sanitarium",
  "abbey",
  "graveyard",
  "guild",
  "blacksmith",
  "nomadWagon",
] as const;

/** 酒馆减压服务有效恢复量（含 Prophet 等村庄威胁修正）。 */
export function effectiveHamletStressRecoveryAmount(
  d: DungeonState,
  building: string,
  baseAmount: number,
): number {
  const script = readActiveBossThreatScript(d);
  if (!script || building !== "tavern") return baseAmount;
  const delta = tavernStressRecoveryDeltaFromBossThreat(script);
  return Math.max(0, baseAmount + delta);
}

/** 疗养院单次治疗有效 Life（含 Hag 等村庄威胁修正）。 */
export function effectiveHamletSanitariumHealAmount(d: DungeonState, baseAmount: number): number {
  const script = readActiveBossThreatScript(d);
  if (!script) return baseAmount;
  const delta = sanitariumHealLifeDeltaFromBossThreat(script);
  return Math.max(0, baseAmount + delta);
}

export function survivalistProvisionDiceReduction(d: DungeonState): number {
  const script = readActiveBossThreatScript(d);
  if (!script) return 0;
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  });
  return passive.status === "ok" && passive.effect === "survivalistProvisionDiceReduction"
    ? passive.amount
    : 0;
}

/** 村庄建筑付费服务额外金币消耗（如 Drowned Crew Repay， 仅作用于付费服务）。 */
export function hamletServiceGoldDeltaFromActiveBossThreat(d: DungeonState): number {
  const script = readActiveBossThreatScript(d);
  if (!script) return 0;
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  });
  if (passive.status !== "ok" || passive.effect !== "hamletServiceGoldDelta") return 0;
  return passive.goldDelta;
}

/** Flesh I · Creeping Sickness：每日末未访建筑放伤口；Hamlet 阶段结束清建筑代币。 */
export function applyBossThreatCreepingSicknessEndOfHamletDay(state: GameState): ApplyResult {
  const d = state.dungeon;
  const h = d?.hamlet;
  if (!d || !h) return { state, events: [] };
  const script = readActiveBossThreatScript(d);
  const perBuilding = script ? creepingSicknessWoundsPerUnvisitedBuildingFromBossThreat(script) : 0;
  if (perBuilding <= 0) return { state, events: [] };

  const visited = new Set(h.visitedBuildings ?? []);
  let buildingWounds: Partial<Record<string, number>> = { ...(h.buildingWounds ?? {}) };
  const added: string[] = [];
  for (const building of CREEPING_SICKNESS_HAMLET_BUILDINGS) {
    if (visited.has(building)) continue;
    const next = (buildingWounds[building] ?? 0) + perBuilding;
    buildingWounds[building] = next;
    added.push(`${building}+${perBuilding}`);
  }
  const prepComplete = h.phase === "preparationComplete";
  if (prepComplete) buildingWounds = {};

  const messages: string[] = [];
  if (added.length) {
    messages.push(
      `迫近威胁 · Creeping Sickness：未访建筑累积伤口（${added.join("、")}；${script!.displayName}）`,
    );
  }
  if (prepComplete && h.buildingWounds && Object.keys(h.buildingWounds).length) {
    messages.push(
      `Hamlet 阶段结束：清除建筑上剩余伤口代币（Creeping Sickness ${perBuilding === 3 ? "III" : perBuilding === 2 ? "II" : "I"}）`,
    );
  }
  if (!added.length && !prepComplete) return { state, events: [] };

  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        hamlet: { ...h, buildingWounds },
      },
    },
    events: messages.length ? [{ type: "dungeonUpdated", message: messages.join("；") }] : [],
  };
}

type HamletHero = DungeonState["heroes"][number];

/** 访问建筑时把建筑上 Creeping Sickness 伤口转移给当前英雄。 */
export function transferCreepingSicknessBuildingWoundsToHero(
  d: DungeonState,
  hero: HamletHero,
  building: string,
  seed?: number,
):
  | {
      readonly status: "ok";
      readonly dungeon: DungeonState;
      readonly hero: HamletHero;
      readonly health?: {
        readonly effect: HeroHealthEffect;
        readonly resolution: Extract<HeroHealthResolution, { status: "resolved" }>;
      };
    }
  | { readonly status: "refused"; readonly reason: string } {
  const woundsOnBuilding = d.hamlet?.buildingWounds?.[building] ?? 0;
  if (woundsOnBuilding <= 0) return { status: "ok", dungeon: d, hero };
  if (!hero.attributesVerified || hero.life === undefined || hero.wounds === undefined || hero.dead)
    return { status: "refused", reason: "Creeping Sickness 转移伤口缺已核实 Life / 伤口" };

  const healthState = { life: hero.life, wounds: hero.wounds, dead: false };
  const effect = {
    type: "wounds",
    amounts: Array.from({ length: woundsOnBuilding }, () => 1),
  } as const;
  const seeded =
    d.warrensGameplayRules && seed !== undefined
      ? resolveSeededHeroHealth(healthState, effect, seed, d.cursor)
      : undefined;
  const health = seeded ?? resolveHeroHealth(healthState, effect);
  if (health.status !== "resolved") {
    return {
      status: "refused",
      reason:
        health.status === "refused" ? health.reason : "Creeping Sickness 伤口转移需掷骰（待确认）",
    };
  }

  const buildingWounds = { ...(d.hamlet!.buildingWounds ?? {}) };
  delete buildingWounds[building];
  return {
    status: "ok",
    dungeon: {
      ...d,
      hamlet: { ...d.hamlet!, buildingWounds },
      ...(seeded ? { cursor: seeded.rngCursor } : {}),
    },
    hero: { ...hero, wounds: health.state.wounds, ...(health.deathblow ? { dead: true } : {}) },
    ...(seeded ? { health: { effect, resolution: health } } : {}),
  };
}
