import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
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
  shamblerITentacleBattleStartStance,
} from "./shambler-i";

const STANCES = ["aggressive", "defensive", "ranged", "support"] as const;
const SHAMBLER_SCRIPT_IDS = new Set([
  SHAMBLER_I_SCRIPT_ID,
  "boss:cove:shambler:2",
  "boss:cove:shambler:3",
]);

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
): BossSummonOk["value"] | null {
  if (!SHAMBLER_SCRIPT_IDS.has(script.id)) return null;
  const result = runBossHook(script, "summon", {
    scriptId: script.id,
    skillSlot: 0,
    purpose: "battleStartTentacle",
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

function occupiedStanceIndexes(battle: BattleState): Set<number> {
  const occupied = new Set<number>();
  for (const entity of livingMonsters(battle)) {
    const index = STANCES.indexOf(entity.stance as (typeof STANCES)[number]);
    if (index < 0) continue;
    for (let slot = index; slot < index + entity.stanceSlots!; slot += 1) occupied.add(slot);
  }
  return occupied;
}

function openStancePositions(battle: BattleState, width: 1, limit: number): number[] {
  const occupied = occupiedStanceIndexes(battle);
  const open: number[] = [];
  for (let position = 0; position + width <= 4; position += 1) {
    if (open.length >= limit) break;
    let fits = true;
    for (let slot = position; slot < position + width; slot += 1) {
      if (occupied.has(slot)) {
        fits = false;
        break;
      }
    }
    if (fits) {
      open.push(position);
      for (let slot = position; slot < position + width; slot += 1) occupied.add(slot);
    }
  }
  return open;
}

function stanceAreaId(battle: BattleState, stance: (typeof STANCES)[number]): string | null {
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

export function readShamblerBattleStartTentaclePlan(
  script: BossScriptDefinition,
): BossSummonOk["value"] | null {
  return readTentaclePlan(script, tentacleCardIdForScript(script.id));
}

/** Shambler：开战 Absolute Darkness（Torch→0）并至多写入 2 条触手。 */
export function applyShamblerBattleStart(state: GameState): ApplyResult {
  const battle = state.battle;
  if (!battle) return { state, events: [] };
  const scriptId = resolveEncounterBossScriptId(state);
  if (!scriptId || !SHAMBLER_SCRIPT_IDS.has(scriptId)) return { state, events: [] };
  const script = getBossScript(scriptId);
  if (!script) return { state, events: [] };
  if (!shamblerEntity(battle)) return { state, events: [] };

  const targetLight = COVE_SHAMBLER_I_CONTENT.abilities.absoluteDarknessBattleLight;
  const cap = COVE_SHAMBLER_I_CONTENT.abilities.battleStartTentacleCap;
  const plan = readShamblerBattleStartTentaclePlan(script);
  const tentacleId = tentacleCardIdForScript(scriptId);
  const card = plan ? readMonsterCard(battle, tentacleId) : null;
  const existingTentacles = livingMonsters(battle).filter(
    (e) => e.monsterCardId === tentacleId,
  ).length;
  const toSummon = plan && card ? Math.min(cap, Math.max(0, cap - existingTentacles)) : 0;

  let nextBattle = { ...battle, light: targetLight };
  const events: GameEvent[] = [
    {
      type: "dungeonUpdated",
      message: `Shambler · Absolute Darkness：战斗 Torch → ${targetLight}（${script.displayName}）`,
    },
  ];

  if (!plan || !card || toSummon === 0) {
    return { state: { ...state, battle: nextBattle }, events };
  }

  const prefer = plan.fixedStance ?? shamblerITentacleBattleStartStance();
  const preferIndex = STANCES.indexOf(prefer);
  const width = 1 as const;
  const entities: BattleEntity[] = [...nextBattle.entities];
  const slots = openStancePositions({ ...nextBattle, entities }, width, toSummon).sort((a, b) => {
    if (a === preferIndex) return -1;
    if (b === preferIndex) return 1;
    return a - b;
  });

  for (let i = 0; i < slots.length; i += 1) {
    const position = slots[i]!;
    const fixedStance = STANCES[position]!;
    const areaId = stanceAreaId({ ...nextBattle, entities }, fixedStance);
    if (!areaId) break;
    const dodge =
      (card as MonsterCardView & { readonly dodge?: number }).dodge ??
      (card as { readonly dodge?: number }).dodge ??
      0;
    entities.push({
      id: `boss:shambler:tentacle:${existingTentacles + i}`,
      side: "monster",
      hero: null,
      monsterCardId: card.id,
      life: card.life,
      dodge,
      areaId,
      stance: fixedStance,
      stanceSlots: width,
      shuffleResist: monsterShuffleResist(card),
      wounds: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    });
  }

  const summoned = entities.length - nextBattle.entities.length;
  if (summoned > 0) {
    events.push({
      type: "dungeonUpdated",
      message: `Shambler：开战召唤 ${summoned} 条 ${tentacleId}（至多 ${cap}；${script.displayName}）`,
    });
  }

  nextBattle = {
    ...nextBattle,
    entities,
    monsters: nextBattle.monsters?.some((entry) => entry.id === card.id)
      ? nextBattle.monsters
      : [...(nextBattle.monsters ?? []), card],
  };

  return { state: { ...state, battle: nextBattle }, events: [...events] };
}
