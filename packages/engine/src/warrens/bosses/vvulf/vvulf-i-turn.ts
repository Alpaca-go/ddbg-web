import {
  rejectBattleCommand,
  skillTargetView,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { fixedDamageResolution } from "../../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../../shared/battle/battle-health";
import { applyBattleSkillStatuses } from "../../../shared/battle/battle-skill-status";
import { resolveAttackDamage } from "../../../shared/core/attack-damage";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { passiveDamageWounds } from "../../../shared/core/passive";
import { resolveBattlePressure } from "../../../shared/core/pressure";
import { endAfterCasualties, removeCasualties } from "../../../shared/dungeon/encounter-casualties";
import { finishTurn } from "../../../shared/dungeon/encounter-turn-end";
import { newlyDefeatedIds } from "../../../shared/dungeon/encounter-state";
import { readVvulfRoomContent, summonVvulfBrigand, vvulfSummonEntityId } from "./vvulf-i-summon";

export function expandVvulfInitiative(
  deck: BattleEntity["side"][],
  battle: BattleState,
  state: GameState,
) {
  const card = readVvulfRoomContent(state)?.faces[0];
  return card &&
    battle.entities.some((entity) => entity.monsterCardId === card.rawId && !entity.dead)
    ? [...deck, "monster" as const]
    : deck;
}

export function recordVvulfTurn(state: GameState, actor: BattleEntity): GameState {
  const battle = state.battle;
  const card = readVvulfRoomContent(state)?.faces[0];
  if (!battle?.encounter || !card || actor.monsterCardId !== card.rawId) return state;
  return {
    ...state,
    battle: {
      ...battle,
      encounter: { ...battle.encounter, vvulfActions: (battle.encounter.vvulfActions ?? 0) + 1 },
    },
  };
}

export function vvulfActionQuotaReached(state: GameState, actor: BattleEntity): boolean {
  const content = readVvulfRoomContent(state);
  return (
    !content ||
    actor.monsterCardId !== content.faces[0].rawId ||
    (state.battle?.encounter?.vvulfActions ?? 0) >= content.abilities.actionsPerRound
  );
}

export function clearVvulfCompanions(result: ApplyResult, ids: readonly string[]) {
  const battle = result.state.battle!;
  const card = readVvulfRoomContent(result.state)?.faces[0];
  if (
    !card ||
    !battle.entities.some(
      (entity) => entity.monsterCardId === card.rawId && entity.dead && ids.includes(entity.id),
    )
  )
    return { result, ids };
  const companions = battle.entities.filter(({ side, dead }) => side === "monster" && !dead);
  const { vvulfBarrelAreaId: _barrel, ...withoutBarrel } = battle;
  void _barrel;
  return {
    ids: [...ids, ...companions.map(({ id }) => id)],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...withoutBarrel,
          entities: battle.entities.map((entity) =>
            companions.includes(entity) ? { ...entity, dead: true } : entity,
          ),
        },
      },
    },
  };
}

function finishVvulfSpecialAction(
  result: ApplyResult,
  initial: NonNullable<GameState["battle"]>,
  actorId: string,
): ApplyResult {
  if (result.events.some(({ type }) => type === "commandRefused")) return result;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some(({ type }) => type === "commandRefused")) return pressure;
  const casualties = removeCasualties(
    pressure,
    newlyDefeatedIds(initial, pressure.state.battle!.entities),
  );
  return endAfterCasualties(casualties) ?? finishTurn(casualties.state, actorId, casualties.events);
}

export function prepareVvulfTimesUp(state: GameState, actorId: string): ApplyResult | null {
  const battle = state.battle!;
  const content = readVvulfRoomContent(state);
  const areaId = battle.vvulfBarrelAreaId;
  if (
    !areaId ||
    !content ||
    !battle.entities.some(
      ({ id, monsterCardId }) => id === actorId && monsterCardId === content.faces[0].rawId,
    )
  )
    return null;
  const { vvulfBarrelAreaId: _barrel, ...withoutBarrel } = battle;
  void _barrel;
  const targets = battle.entities.filter((entity) => !entity.dead && entity.areaId === areaId);
  const damage = content.abilities.barrelOBombs.removeAndDamage;
  const hits = targets.map((target) => {
    const view = skillTargetView(target, battle);
    const { damageDealt } = resolveAttackDamage(view, damage, false, target.protection === true);
    return { target, view, damageDealt };
  });
  const entities = battle.entities.map((entity) => {
    const hit = hits.find(({ target }) => target.id === entity.id);
    if (!hit || entity.side !== "monster") return entity;
    const wounds = entity.wounds + hit.damageDealt;
    return { ...entity, wounds, dead: wounds >= entity.life! };
  });
  const healthEffects = hits.flatMap(({ target, view, damageDealt }) =>
    target.side === "hero"
      ? [
          {
            entityId: target.id,
            side: "hero" as const,
            source: "attack" as const,
            effect: {
              type: "wounds" as const,
              amounts: [damageDealt, ...(damageDealt > 0 ? passiveDamageWounds(view) : [])],
            },
          },
        ]
      : [],
  );
  const actor = battle.entities.find(({ id }) => id === actorId)!;
  const health = applySkillHealth(
    withoutBarrel,
    entities,
    { resolution: fixedDamageResolution(actor, "Time's Up!"), healthEffects },
    state.seed,
    battle.rngCursor,
    actorId,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  return finishVvulfSpecialAction(
    {
      state: {
        ...state,
        battle: { ...withoutBarrel, entities: health.entities, rngCursor: health.rngCursor },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: `Time's Up!：移除 ${areaId} 区炸药桶，同区角色承受 ${damage} 点基础伤害`,
        },
        ...health.events,
      ],
    },
    battle,
    actorId,
  );
}

export function prepareVvulfTowerShield(
  state: GameState,
  actorId: string,
  skillSlot: number,
  rngCursor: number,
): ApplyResult | null {
  const battle = state.battle!;
  const content = readVvulfRoomContent(state);
  if (
    skillSlot !== 2 ||
    !content ||
    !battle.entities.some(
      ({ id, monsterCardId }) => id === actorId && monsterCardId === content.faces[0].rawId,
    )
  )
    return null;
  const skill = content.faces[0].skills.find((entry) => entry.slot === 2)!;
  const guarded = applyBattleSkillStatuses(
    battle,
    battle.entities,
    actorId,
    [],
    state.seed,
    rngCursor,
    skill.selfEffects,
  );
  if (guarded.status === "refused") return rejectBattleCommand(state, guarded.reason);
  const level = content.faces[0].level;
  const abilities = content.abilities;
  const cardId =
    "summonCardId" in abilities ? abilities.summonCardId : abilities.towerShield.fusilierCardId;
  const summoned = summonVvulfBrigand(
    {
      ...state,
      battle: { ...battle, entities: guarded.entities, rngCursor: guarded.rngCursor },
    },
    level,
    cardId,
    {
      entityId: vvulfSummonEntityId(level, battle.entities.length),
      chainCrowding: true,
      logLabel: "Tower Shield",
      withInitiative: true,
      chainEvents: guarded.events,
    },
  );
  return finishVvulfSpecialAction(summoned, battle, actorId);
}
