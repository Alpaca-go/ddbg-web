import { vvulfIContent } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  rejectBattleCommand,
  skillTargetView,
  type BattleEntity,
  type BattleState,
} from "../../../shared/battle/battle";
import { fixedDamageResolution } from "../../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../../shared/battle/battle-health";
import { summonMonsterRulebook31 } from "../../../shared/battle/battle-monster-summon";
import { applyBattleSkillStatuses } from "../../../shared/battle/battle-skill-status";
import { resolveAttackDamage } from "../../../shared/core/attack-damage";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import { passiveDamageWounds } from "../../../shared/core/passive";
import { resolveBattlePressure } from "../../../shared/core/pressure";
import {
  endAfterCasualties,
  finishTurn,
  newlyDefeatedIds,
  removeCasualties,
} from "../../../shared/dungeon/encounter";
import { vvulfIRoomActive } from "./vvulf-i-summon";

const vvulfCard = vvulfIContent.faces[0];
const isVvulf = (entity: BattleEntity) => entity.monsterCardId === vvulfCard.rawId;

export function expandVvulfInitiative(
  deck: BattleEntity["side"][],
  battle: BattleState,
  state: GameState,
) {
  return vvulfIRoomActive(state) &&
    battle.entities.some((entity) => isVvulf(entity) && !entity.dead)
    ? [...deck, "monster" as const]
    : deck;
}

export function recordVvulfTurn(state: GameState, actor: BattleEntity): GameState {
  const battle = state.battle;
  if (!battle?.encounter || !vvulfIRoomActive(state) || !isVvulf(actor)) return state;
  return {
    ...state,
    battle: {
      ...battle,
      encounter: { ...battle.encounter, vvulfActions: (battle.encounter.vvulfActions ?? 0) + 1 },
    },
  };
}

export function vvulfActionQuotaReached(state: GameState, actor: BattleEntity): boolean {
  return (
    !vvulfIRoomActive(state) ||
    !isVvulf(actor) ||
    (state.battle?.encounter?.vvulfActions ?? 0) >= vvulfIContent.abilities.actionsPerRound
  );
}

export function clearVvulfCompanions(result: ApplyResult, ids: readonly string[]) {
  const battle = result.state.battle!;
  if (
    !vvulfIRoomActive(result.state) ||
    !battle.entities.some((entity) => isVvulf(entity) && entity.dead && ids.includes(entity.id))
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

export function finishVvulfISpecialAction(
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

export function prepareVvulfITimesUp(state: GameState, actorId: string): ApplyResult | null {
  const battle = state.battle!;
  const areaId = battle.vvulfBarrelAreaId;
  if (
    !areaId ||
    !vvulfIRoomActive(state) ||
    !battle.entities.some(
      ({ id, monsterCardId }) => id === actorId && monsterCardId === vvulfCard.rawId,
    )
  )
    return null;
  const { vvulfBarrelAreaId: _barrel, ...withoutBarrel } = battle;
  void _barrel;
  const targets = battle.entities.filter((entity) => !entity.dead && entity.areaId === areaId);
  const damage = vvulfIContent.abilities.barrelOBombs.removeAndDamage;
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
  return finishVvulfISpecialAction(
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

export function prepareVvulfITowerShield(
  state: GameState,
  actorId: string,
  skillSlot: number,
  rngCursor: number,
): ApplyResult | null {
  const battle = state.battle!;
  if (
    skillSlot !== 2 ||
    !vvulfIRoomActive(state) ||
    !battle.entities.some(
      ({ id, monsterCardId }) => id === actorId && monsterCardId === vvulfCard.rawId,
    )
  )
    return null;
  const skill = vvulfCard.skills.find((entry) => entry.slot === 2)!;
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
  const { fusilierCardId } = vvulfIContent.abilities.towerShield;
  const summoned = summonMonsterRulebook31(
    {
      ...state,
      battle: { ...battle, entities: guarded.entities, rngCursor: guarded.rngCursor },
    },
    fusilierCardId,
    {
      entityId: `vvulf:fusilier:${battle.entities.length}`,
      chainCrowding: true,
      logLabel: "Tower Shield",
      withInitiative: true,
      chainEvents: guarded.events,
    },
  );
  return finishVvulfISpecialAction(summoned, battle, actorId);
}
