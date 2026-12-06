import type { ApplyResult, GameState } from "../../../shared/core/command";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossScriptId, BossSummonOk } from "../../../core/bosses/types";
import { summonMonsterRulebook31 } from "../../../shared/battle/battle-monster-summon";

const SIREN_SCRIPT_IDS = ["boss:cove:siren:1", "boss:cove:siren:2", "boss:cove:siren:3"] as const;

function isSirenScript(id: BossScriptId | undefined): id is (typeof SIREN_SCRIPT_IDS)[number] {
  return id !== undefined && (SIREN_SCRIPT_IDS as readonly string[]).includes(id);
}

export function readSirenSummonPlan(
  script: BossScriptDefinition,
  skillSlot: number,
  purpose: "devourSummon" | "pressureCrashSummon" | "highTidePelagic",
): BossSummonOk["value"] | null {
  if (!isSirenScript(script.id)) return null;
  const result = runBossHook(script, "summon", { scriptId: script.id, skillSlot, purpose });
  if (result.status !== "ok") return null;
  return result.value;
}

function summonPurposeForSlot(
  script: BossScriptDefinition,
  skillSlot: number,
): "devourSummon" | "pressureCrashSummon" | null {
  if (
    skillSlot === 2 &&
    (readSirenSummonPlan(script, skillSlot, "devourSummon") ||
      readSirenSummonPlan(script, skillSlot, "highTidePelagic"))
  ) {
    return "devourSummon";
  }
  if (skillSlot === 1 && readSirenSummonPlan(script, skillSlot, "pressureCrashSummon")) {
    return "pressureCrashSummon";
  }
  return null;
}

function sirenBossCombatCardId(script: BossScriptDefinition): string | undefined {
  return script.combatEntry?.combatMonsterCardId;
}

export function sirenShouldSummonAfterMonsterSkill(
  state: GameState,
  actorId: string,
  skillSlot: number,
): { purpose: "devourSummon" | "pressureCrashSummon"; cardId: string } | null {
  const battle = state.battle;
  if (!battle?.encounter) return null;
  const scriptId = resolveEncounterBossScriptId(state);
  const script = scriptId ? getBossScript(scriptId) : undefined;
  if (!script || !isSirenScript(script.id)) return null;
  const bossCardId = sirenBossCombatCardId(script);
  const actor = battle.entities.find((entry) => entry.id === actorId);
  if (!actor || actor.dead || !bossCardId || actor.monsterCardId !== bossCardId) return null;
  const purpose = summonPurposeForSlot(script, skillSlot);
  if (!purpose) return null;
  const plan = readSirenSummonPlan(script, skillSlot, purpose);
  if (plan?.miniaturePlacement !== "stanceArea") return null;
  return { purpose, cardId: plan.summonMonsterCardId };
}

export function applySirenRulebook31Summon(
  state: GameState,
  skillSlot: number,
  purpose: "devourSummon" | "pressureCrashSummon",
  chainEvents?: ApplyResult["events"],
): ApplyResult {
  const scriptId = resolveEncounterBossScriptId(state);
  if (!isSirenScript(scriptId)) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  const plan = readSirenSummonPlan(script, skillSlot, purpose);
  if (!plan || plan.miniaturePlacement !== "stanceArea") {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤未声明 stanceArea（R-048）" }],
    };
  }
  const battle = state.battle!;
  const label = purpose === "devourSummon" ? "Siren · Devour" : "Siren · Pressure Crash";
  return summonMonsterRulebook31(state, plan.summonMonsterCardId, {
    entityId: `boss:siren:summon:${battle.entities.length}`,
    logLabel: label,
    ...(chainEvents?.length ? { chainEvents } : {}),
    withInitiative: true,
  });
}

/** 怪物技能结算后链接 Siren Devour / Pressure Crash 召唤（单目标路径）。 */
export function chainSirenSummonAfterMonsterSkill(
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  const pending = sirenShouldSummonAfterMonsterSkill(result.state, actorId, skillSlot);
  if (!pending) return result;
  const summoned = applySirenRulebook31Summon(
    result.state,
    skillSlot,
    pending.purpose,
    result.events,
  );
  if (summoned.events.some((event) => event.type === "commandRefused")) return summoned;
  return summoned;
}

/** @deprecated */
export const readSirenIHighTidePelagicPlan = (script: BossScriptDefinition, skillSlot: number) =>
  readSirenSummonPlan(script, skillSlot, "highTidePelagic");

/** @deprecated */
export const readSirenIHighTideSkillSlot = (script: BossScriptDefinition) =>
  isSirenScript(script.id) && readSirenSummonPlan(script, 2, "devourSummon") ? 2 : null;

/** @deprecated */
export const sirenIHighTideShouldSummonPelagic = (
  state: GameState,
  actorId: string,
  skillSlot: number,
) => sirenShouldSummonAfterMonsterSkill(state, actorId, skillSlot)?.purpose === "devourSummon";

/** @deprecated */
export const applySirenIHighTidePelagicSummon = (state: GameState, skillSlot: number) =>
  applySirenRulebook31Summon(state, skillSlot, "devourSummon");

/** @deprecated */
export const chainSirenIHighTidePelagicAfterMonsterSkill = chainSirenSummonAfterMonsterSkill;

/** @deprecated */
export const applySirenTargetAreaSummon = applySirenRulebook31Summon;
