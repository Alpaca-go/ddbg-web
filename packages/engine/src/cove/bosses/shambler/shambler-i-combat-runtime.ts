import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import { insertMonsterInitiative } from "../../../core/bosses/monster-initiative";
import { planSummonCrowding } from "../../../shared/core/summon-crowding";
import { monsterShuffleResist } from "../../../shared/core/monster-defence";
import type { ApplyResult, GameEvent, GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { runBossHook } from "../../../core/bosses/hooks";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import { COVE_SHAMBLER_I_CONTENT, SHAMBLER_I_SCRIPT_ID } from "./shambler-i-content";
import {
  SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
  SHAMBLER_I_TENTACLE_MONSTER_CARD_ID,
} from "./shambler-i";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;
type BattleStance = (typeof STANCES)[number];
const TENTACLE_OPENING_STANCES = COVE_SHAMBLER_I_CONTENT.setup.tentacleOpeningStances;
const SHAMBLER_SCRIPT_IDS = new Set([
  SHAMBLER_I_SCRIPT_ID,
  "boss:cove:shambler:2",
  "boss:cove:shambler:3",
]);
const SHAMBLER_SKILL_SUMMON_SLOTS = new Set([1, 2]);

function livingMonsters(battle: BattleState) {
  return battle.entities.filter((entity) => entity.side === "monster" && !entity.dead);
}

function shamblerEntity(battle: BattleState): BattleEntity | undefined {
  return livingMonsters(battle).find((entity) =>
    [
      SHAMBLER_I_COMBAT_MONSTER_CARD_ID,
      "monster_large:cove:p004",
      "monster_large:cove:p005",
    ].includes(entity.monsterCardId ?? ""),
  );
}

function readTentaclePlan(
  script: BossScriptDefinition,
  tentacleCardId: string,
  purpose: "battleStartTentacle" | "skill",
  skillSlot: number,
): BossSummonOk["value"] | null {
  if (!SHAMBLER_SCRIPT_IDS.has(script.id)) return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot,
    purpose,
  });
  if (result.status !== "ok") return null;
  if (result.value.summonMonsterCardId !== tentacleCardId) return null;
  return result.value;
}

function readMonsterCard(battle: BattleState, cardId: string): MonsterCardView | null {
  const card = battle.monsters?.find((entry) => entry.id === cardId);
  if (!card || card.verification.unverified) return null;
  if (!Number.isInteger(card.life) || card.life < 1) return null;
  return card;
}

function stanceAreaId(battle: BattleState, stance: BattleStance): string | null {
  if (battle.monsterStanceAreas) return battle.monsterStanceAreas[stance] ?? null;
  const hero = battle.entities.find(
    (entity) => entity.side === "hero" && !entity.dead && entity.stance === stance,
  );
  return hero?.areaId ?? battle.entities.find((e) => e.side === "hero" && !e.dead)?.areaId ?? null;
}

function tentacleCardIdForScript(scriptId: string): string {
  if (scriptId === SHAMBLER_I_SCRIPT_ID) return SHAMBLER_I_TENTACLE_MONSTER_CARD_ID;
  if (scriptId === "boss:cove:shambler:2") return "monster_medium:cove:p025";
  return "monster_medium:cove:p027";
}

function vacantTentacleStances(battle: BattleState, tentacleCardId: string): BattleStance[] {
  const occupied = new Set(
    livingMonsters(battle)
      .filter((entity) => entity.monsterCardId === tentacleCardId)
      .map((entity) => entity.stance),
  );
  return TENTACLE_OPENING_STANCES.filter((stance) => !occupied.has(stance));
}

function appendTentacles(
  state: GameState,
  battle: BattleState,
  script: BossScriptDefinition,
  tentacleId: string,
  stances: readonly BattleStance[],
  idPrefix: string,
): ApplyResult {
  const card = readMonsterCard(battle, tentacleId);
  if (!card || !stances.length) return { state, events: [] };
  const cap = COVE_SHAMBLER_I_CONTENT.abilities.battleStartTentacleCap;
  const living = livingMonsters(battle).filter((e) => e.monsterCardId === tentacleId).length;
  const allowance = Math.min(stances.length, Math.max(0, cap - living));
  if (allowance === 0) return { state, events: [] };

  let next = { ...state, battle };
  const events: GameEvent[] = [];
  for (const fixedStance of stances.slice(0, allowance)) {
    const current = next.battle;
    const areaId = stanceAreaId(current, fixedStance);
    if (!areaId) continue;
    const slot = STANCES.indexOf(fixedStance);
    const occupied = livingMonsters(current).some((entity) => {
      if (!entity.stance) return false;
      const start = STANCES.indexOf(entity.stance);
      return start >= 0 && slot >= start && slot < start + (entity.stanceSlots ?? 1);
    });
    if (occupied) continue;
    const placement = current.monsterStanceAreas
      ? planSummonCrowding(next, areaId, 1)
      : { battle: current };
    if ("status" in placement) continue;
    const dodge = card.dodge ?? 0;
    const tentacle: BattleEntity = {
      id: `${idPrefix}:${battle.choiceCursor}:${events.length}`,
      side: "monster",
      hero: null,
      monsterCardId: card.id,
      life: card.life,
      dodge,
      areaId,
      stance: fixedStance,
      stanceSlots: 1,
      shuffleResist: monsterShuffleResist(card),
      wounds: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    };
    next = {
      ...next,
      battle: {
        ...placement.battle,
        entities: [...placement.battle.entities, tentacle],
        choiceCursor: current.choiceCursor + 1,
      },
    };
    if (current.monsterStanceAreas && current.encounter) {
      next = { ...next, battle: insertMonsterInitiative(next).battle! };
    }
    events.push({
      type: "dungeonUpdated",
      message: `Shambler：召唤 ${tentacleId} → ${fixedStance}（${script.displayName}）`,
    });
  }
  return { state: events.length ? next : state, events };
}

export function readShamblerBattleStartTentaclePlan(
  script: BossScriptDefinition,
): BossSummonOk["value"] | null {
  return readTentaclePlan(script, tentacleCardIdForScript(script.id), "battleStartTentacle", 0);
}

export function shamblerSkillShouldSummonTentacles(
  state: GameState,
  actorId: string,
  skillSlot: number,
): boolean {
  const battle = state.battle;
  if (!battle || !SHAMBLER_SKILL_SUMMON_SLOTS.has(skillSlot)) return false;
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !SHAMBLER_SCRIPT_IDS.has(scriptId)) return false;
  const actor = battle.entities.find((entity) => entity.id === actorId);
  if (!actor || actor.dead || actor.side !== "monster") return false;
  if (!shamblerEntity(battle) || actor.id !== shamblerEntity(battle)?.id) return false;
  const script = getBossScript(scriptId);
  if (!script) return false;
  const plan = readTentaclePlan(script, tentacleCardIdForScript(scriptId), "skill", skillSlot);
  return !!plan;
}

/** 技能 1/2 后：场上触手不足 2 时补 remote/support。 */
export function chainShamblerTentacleAfterMonsterSkill(
  result: ApplyResult,
  actorId: string,
  skillSlot: number,
): ApplyResult {
  if (result.events.some((event) => event.type === "commandRefused")) return result;
  if (!shamblerSkillShouldSummonTentacles(result.state, actorId, skillSlot)) return result;
  const battle = result.state.battle;
  if (!battle) return result;
  const scriptId = resolveEncounterBossScriptId(result.state);
  const script = scriptId ? getBossScript(scriptId) : undefined;
  if (!scriptId || !script) return result;
  const tentacleId = tentacleCardIdForScript(scriptId);
  const vacant = vacantTentacleStances(battle, tentacleId);
  const summoned = appendTentacles(
    result.state,
    battle,
    script,
    tentacleId,
    vacant,
    "boss:shambler:skill-summon",
  );
  return {
    state: summoned.state,
    events: [...result.events, ...summoned.events],
  };
}

/** Shambler：开战 Absolute Darkness（Torch→0）并写入 remote+support 两条触手（至多 2）。 */
export function applyShamblerBattleStart(state: GameState): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !SHAMBLER_SCRIPT_IDS.has(scriptId)) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  if (!shamblerEntity(battle)) return { state, events: [] };

  const targetLight = COVE_SHAMBLER_I_CONTENT.abilities.absoluteDarknessBattleLight;
  const plan = readShamblerBattleStartTentaclePlan(script);
  const tentacleId = tentacleCardIdForScript(scriptId);
  const events: GameEvent[] = [
    {
      type: "dungeonUpdated",
      message: `Shambler · Absolute Darkness：战斗 Torch → ${targetLight}（${script.displayName}）`,
    },
  ];

  const nextState: GameState = {
    ...state,
    battle: { ...battle, light: targetLight },
  };

  if (!plan) return { state: nextState, events };

  const vacant = vacantTentacleStances(nextState.battle!, tentacleId);
  const summoned = appendTentacles(
    nextState,
    nextState.battle!,
    script,
    tentacleId,
    vacant,
    "boss:shambler:tentacle",
  );
  return {
    state: summoned.state,
    events: [...events, ...summoned.events],
  };
}
