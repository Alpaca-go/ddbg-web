import type { BattleArea } from "../../shared/battle/battle";
import { rejectBattleCommand } from "../../shared/battle/reject-battle-command";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { readActiveWarrensRoomEffect } from "./room-active-effect";

export function readWarrensRoomEffect<K extends WarrensRoomReviewedEffect["kind"]>(
  state: GameState,
  kind: K,
): Extract<WarrensRoomReviewedEffect, { kind: K }> | undefined {
  const effect = readActiveWarrensRoomEffect(state.dungeon);
  return effect?.kind === kind
    ? (effect as Extract<WarrensRoomReviewedEffect, { kind: K }>)
    : undefined;
}

export function warrensAreaTagged(
  battle: NonNullable<GameState["battle"]>,
  areaId: string,
  tag: keyof BattleArea,
) {
  const area = battle.areas.find((a) => a.id === areaId);
  return area && tag in area && (area as Record<string, unknown>)[tag] === true;
}

export function applyBlightToEntity(
  state: GameState,
  entityId: string,
  stacks: number,
  duration: number,
  trigger: string,
  events: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle!;
  const entity = battle.entities.find((e) => e.id === entityId);
  if (!entity || entity.dead) return { state, events: [...events] };
  const resolution = fixedDamageResolution(entity, `area:${trigger}`);
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: Array.from({ length: stacks }, () => ({
          kind: "blight" as const,
          amount: 1,
          duration,
        })),
      },
    ],
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [
      ...events,
      ...statuses.events,
      {
        type: "passiveTriggered",
        entityId,
        trigger,
        message: `${trigger}：${stacks}×腐蚀 ${duration}t`,
      },
    ],
  };
}

/** 位移结算时是否由怪物技能引起；无 shuffleContinuation 时按未触发处理。 */
export function warrensDisplacementFromEnemy(state: GameState): boolean {
  const cont = state.battle?.shuffleContinuation;
  if (!cont || cont.type !== "monsterSkillResolved") return false;
  const actor = state.battle!.entities.find((e) => e.id === cont.actorId);
  return actor?.side === "monster";
}
