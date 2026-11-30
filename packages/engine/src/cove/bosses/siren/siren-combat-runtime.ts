import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossScriptId, BossSummonOk } from "../../../core/bosses/types";
import { sirenPelagicSummonStance } from "./siren-shared";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;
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

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function readMonsterCard(battle: BattleState, cardId: string): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === cardId);
  if (!card || card.verification.unverified) return null;
  if (!Number.isInteger(card.life) || card.life < 1) return null;
  return card;
}

function stanceTrackFree(battle: BattleState, position: number, width: 1 | 2): boolean {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    const index = STANCES.indexOf(entity.stance as (typeof STANCES)[number]);
    if (index < 0) return false;
    for (let slot = index; slot < index + entity.stanceSlots!; slot += 1) occupied.add(slot);
  }
  for (let slot = position; slot < position + width; slot += 1) {
    if (occupied.has(slot)) return false;
  }
  return position >= 0 && position + width <= 4;
}

function areaOccupancy(battle: BattleState, areaId: string): number {
  return battle.entities
    .filter((entity) => !entity.dead && entity.areaId === areaId)
    .reduce((sum, entity) => sum + (entity.side === "hero" ? 1 : entity.stanceSlots!), 0);
}

function areaHasSpaceForSummon(battle: BattleState, areaId: string, width: 1 | 2): boolean {
  const area = battle.areas.find((entry) => entry.id === areaId);
  if (!area || !Number.isSafeInteger(area.capacity)) return false;
  return areaOccupancy(battle, areaId) + width <= area.capacity!;
}

function sirenBossEntity(
  battle: BattleState,
  script: BossScriptDefinition,
): BattleEntity | undefined {
  const combatMonsterCardId = script.combatEntry?.combatMonsterCardId;
  if (!combatMonsterCardId) return undefined;
  return livingMonsters(battle).find((entity) => entity.monsterCardId === combatMonsterCardId);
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
  const actor = battle.entities.find((entry) => entry.id === actorId);
  if (!actor || actor.dead || !sirenBossEntity(battle, script)) return null;
  const boss = sirenBossEntity(battle, script);
  if (!boss || actor.monsterCardId !== boss.monsterCardId) return null;
  const purpose = summonPurposeForSlot(script, skillSlot);
  if (!purpose) return null;
  const plan = readSirenSummonPlan(script, skillSlot, purpose);
  if (plan?.miniaturePlacement !== "targetArea") return null;
  return { purpose, cardId: plan.summonMonsterCardId };
}

export function applySirenTargetAreaSummon(
  state: GameState,
  skillSlot: number,
  targetAreaId: string,
  purpose: "devourSummon" | "pressureCrashSummon",
): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (!isSirenScript(scriptId)) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script || !sirenBossEntity(battle, script)) return { state, events: [] };

  const plan = readSirenSummonPlan(script, skillSlot, purpose);
  if (!plan || plan.miniaturePlacement !== "targetArea") {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤落点语义未核实（R-048）" }],
    };
  }

  const card = readMonsterCard(battle, plan.summonMonsterCardId);
  if (!card) {
    return {
      state,
      events: [
        {
          type: "commandRefused",
          message: `Siren 缺少已核实 ${plan.summonMonsterCardId}（R-048）`,
        },
      ],
    };
  }

  if (!battle.areas.some((area) => area.id === targetAreaId)) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤目标区域无效（R-048）" }],
    };
  }

  const fixedStance = plan.fixedStance ?? sirenPelagicSummonStance();
  if (fixedStance !== sirenPelagicSummonStance()) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤姿态未核实（R-048）" }],
    };
  }

  const width = 1 as const;
  const position = STANCES.indexOf(fixedStance);
  if (!stanceTrackFree(battle, position, width)) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤姿态轨无空间（R-048）" }],
    };
  }
  if (!areaHasSpaceForSummon(battle, targetAreaId, width)) {
    return {
      state,
      events: [{ type: "commandRefused", message: "Siren 召唤目标区域容量不足（R-048）" }],
    };
  }

  const summonId = `boss:siren:summon:${battle.entities.length}`;
  const dodge =
    (card as MonsterCardView & { readonly dodge?: number }).dodge ??
    (card as { readonly dodge?: number }).dodge ??
    0;
  const entity: BattleEntity = {
    id: summonId,
    side: "monster",
    hero: null,
    monsterCardId: card.id,
    life: card.life,
    dodge,
    areaId: targetAreaId,
    stance: fixedStance,
    stanceSlots: width,
    shuffleResist: monsterShuffleResist(card),
    wounds: 0,
    skillIds: [],
    guard: false,
    dead: false,
    ...(card.innateProtection === undefined
      ? {}
      : { innateProtection: card.innateProtection, protection: card.innateProtection }),
    bleed: [],
    blight: [],
  };

  return {
    state: {
      ...state,
      battle: {
        ...battle,
        entities: [...battle.entities, entity],
        monsters: battle.monsters?.some((entry) => entry.id === card.id)
          ? battle.monsters
          : [...(battle.monsters ?? []), card],
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Siren · ${purpose === "devourSummon" ? "Devour" : "Pressure Crash"}：召唤 ${card.id}（${targetAreaId}）`,
      },
    ],
  };
}

/** 怪物技能结算后链接 Siren Devour / Pressure Crash 召唤（单目标路径）。 */
export function chainSirenSummonAfterMonsterSkill(
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
  targetAreaId: string,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  const pending = sirenShouldSummonAfterMonsterSkill(result.state, actorId, skillSlot);
  if (!pending) return result;
  const summoned = applySirenTargetAreaSummon(
    result.state,
    skillSlot,
    targetAreaId,
    pending.purpose,
  );
  if (summoned.events.some((event) => event.type === "commandRefused")) return summoned;
  return {
    state: summoned.state,
    events: [...result.events, ...summoned.events],
  };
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
export const applySirenIHighTidePelagicSummon = (
  state: GameState,
  skillSlot: number,
  targetAreaId: string,
) => applySirenTargetAreaSummon(state, skillSlot, targetAreaId, "devourSummon");

/** @deprecated */
export const chainSirenIHighTidePelagicAfterMonsterSkill = chainSirenSummonAfterMonsterSkill;
