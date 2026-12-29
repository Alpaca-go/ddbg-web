import type { BattleArea, BattleEntity, BattleState } from "../../../shared/battle/battle";
import { rejectBattleCommand } from "../../../shared/battle/reject-battle-command";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { getBossScript } from "../../../core/bosses/registry";
import { SIREN_SONG_OF_DESIRE_RED_STAR_AREA_ID } from "./siren-shared";

const SIREN_SCRIPT_IDS = new Set(["boss:cove:siren:1", "boss:cove:siren:2", "boss:cove:siren:3"]);
const HERO_STANCES = ["aggressive", "defensive", "ranged", "support"] as const;

function isSirenBossActor(
  battle: BattleState,
  scriptId: import("../../../core/bosses/types").BossScriptId | undefined,
  actorId: string,
) {
  if (!scriptId || !SIREN_SCRIPT_IDS.has(scriptId)) return false;
  const combatMonsterCardId = getBossScript(scriptId)?.combatEntry?.combatMonsterCardId;
  if (!combatMonsterCardId) return false;
  const actor = battle.entities.find((entry) => entry.id === actorId);
  return (
    !!actor &&
    !actor.dead &&
    actor.side === "monster" &&
    actor.monsterCardId === combatMonsterCardId
  );
}

function areaDistance(areas: readonly BattleArea[], from: string, target: string): number {
  if (from === target) return 0;
  const byId = new Map(areas.map((area) => [area.id, area]));
  const seen = new Set<string>([from]);
  let frontier = [from];
  let depth = 0;
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier) {
      if (id === target) return depth;
      for (const adj of byId.get(id)?.adjacent ?? []) {
        if (seen.has(adj)) continue;
        seen.add(adj);
        next.push(adj);
      }
    }
    frontier = next;
    depth += 1;
  }
  return Number.POSITIVE_INFINITY;
}

function areaOccupancy(battle: BattleState, areaId: string, ignoreHeroId: string): number {
  return battle.entities
    .filter((entity) => !entity.dead && entity.areaId === areaId && entity.id !== ignoreHeroId)
    .reduce((sum, entity) => sum + (entity.side === "hero" ? 1 : (entity.stanceSlots ?? 1)), 0);
}

function stepTowardRedStar(battle: BattleState, hero: BattleEntity): string | null {
  const target = SIREN_SONG_OF_DESIRE_RED_STAR_AREA_ID;
  const current = hero.areaId;
  if (current === target) return null;
  const currentDist = areaDistance(battle.areas, current, target);
  const adjacent = battle.areas.find((area) => area.id === current)?.adjacent ?? [];
  let best: string | null = null;
  let bestDist = currentDist;
  for (const next of adjacent) {
    const area = battle.areas.find((entry) => entry.id === next);
    const capacity = area?.capacity;
    if (!area || area.zeroCapacity || capacity === undefined || !Number.isSafeInteger(capacity))
      continue;
    if (areaOccupancy(battle, next, hero.id) >= capacity) continue;
    const dist = areaDistance(battle.areas, next, target);
    if (dist < bestDist) {
      bestDist = dist;
      best = next;
    }
  }
  return best;
}

export function sirenSongOfDesireShouldApply(state: GameState, actorId: string): boolean {
  const battle = state.battle;
  if (!battle?.encounter) return false;
  const scriptId = resolveEncounterBossScriptId(state);
  if (!isSirenBossActor(battle, scriptId, actorId)) return false;
  return (battle.sirenActionsThisRound ?? 0) === 0;
}

/** Song of Desire：Siren 每轮首次行动前，英雄按姿态顺序向红星区域 H 移动 1 步（无 charm）。 */
export function applySirenSongOfDesireBeforeFirstAction(
  state: GameState,
  actorId: string,
): ApplyResult {
  const battle = state.battle;
  if (!battle || !sirenSongOfDesireShouldApply(state, actorId)) return { state, events: [] };
  if (!battle.areas.some((area) => area.id === SIREN_SONG_OF_DESIRE_RED_STAR_AREA_ID)) {
    return rejectBattleCommand(state, "Song of Desire：战斗布局缺少红星区域 H");
  }
  const order = [...battle.entities]
    .filter((entity) => entity.side === "hero" && !entity.dead)
    .sort(
      (a, b) =>
        HERO_STANCES.indexOf(a.stance as (typeof HERO_STANCES)[number]) -
        HERO_STANCES.indexOf(b.stance as (typeof HERO_STANCES)[number]),
    );
  const moves: string[] = [];
  let entities = battle.entities;
  for (const hero of order) {
    const entity = entities.find((entry) => entry.id === hero.id);
    if (!entity || entity.dead) continue;
    const nextArea = stepTowardRedStar({ ...battle, entities }, entity);
    if (!nextArea || nextArea === entity.areaId) continue;
    entities = entities.map((entry) =>
      entry.id === hero.id ? { ...entry, areaId: nextArea } : entry,
    );
    moves.push(`${hero.id}→${nextArea}`);
  }
  if (!moves.length) {
    return {
      state: { ...state, battle: { ...battle, sirenActionsThisRound: 0 } },
      events: [],
    };
  }
  return {
    state: { ...state, battle: { ...battle, entities, sirenActionsThisRound: 0 } },
    events: [
      {
        type: "dungeonUpdated",
        message: `Siren · Song of Desire：${moves.join("、")} 向红星 ${SIREN_SONG_OF_DESIRE_RED_STAR_AREA_ID}（无魅惑）`,
      },
    ],
  };
}

export function bumpSirenActionRoundCount(state: GameState, actorId: string): GameState {
  const battle = state.battle;
  if (!battle) return state;
  const scriptId = resolveEncounterBossScriptId(state);
  if (!isSirenBossActor(battle, scriptId, actorId)) return state;
  return {
    ...state,
    battle: {
      ...battle,
      sirenActionsThisRound: (battle.sirenActionsThisRound ?? 0) + 1,
    },
  };
}
