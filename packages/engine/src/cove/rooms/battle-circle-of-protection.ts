import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { statusProjection } from "../../shared/core/status";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive } from "./room-active-effect";

function protectionAreaId(state: GameState): string | undefined {
  return state.battle?.areas.find((a) => a.coveCircleOfProtection)?.id;
}

/** 星区内有怪物时，所有怪物获得 Protection（可叠加 innate）。 */
export function syncCoveCircleOfProtection(state: GameState): GameState {
  if (!coveMechanicsActive(state) || !coveRoomEffectActive(state, "circleOfProtection"))
    return state;
  const battle = state.battle!;
  const anchor = protectionAreaId(state);
  if (!anchor) return state;
  const occupied = battle.entities.some(
    (e) => e.side === "monster" && !e.dead && e.areaId === anchor,
  );
  return {
    ...state,
    battle: {
      ...battle,
      entities: battle.entities.map((entity) => {
        if (entity.side !== "monster" || entity.dead) return entity;
        if (!occupied) {
          if (!entity.innateProtection && entity.protection)
            return { ...entity, protection: false };
          return entity;
        }
        if (entity.innateProtection) return entity;
        const stacks = entity.statusStacks ?? [];
        const hasToken = stacks.some((s) => s.kind === "protection");
        const nextStacks = hasToken
          ? stacks
          : [...stacks, { kind: "protection" as const, remaining: 1 }];
        return {
          ...entity,
          statusStacks: nextStacks,
          ...statusProjection(nextStacks, entity.innateProtection),
          protection: true,
        };
      }),
    },
  };
}

export function applyCoveCircleOfProtectionOnBattleStart(state: GameState): ApplyResult {
  return { state: syncCoveCircleOfProtection(state), events: [] };
}

export function coveCircleOfProtectionMoveRefusal(
  state: GameState,
  monsterId: string,
  toAreaId: string,
): string | null {
  if (!coveMechanicsActive(state) || !coveRoomEffectActive(state, "circleOfProtection")) return null;
  const anchor = protectionAreaId(state);
  if (!anchor) return null;
  const actor = state.battle!.entities.find((e) => e.id === monsterId);
  if (!actor || actor.side !== "monster" || actor.dead || actor.areaId !== anchor) return null;
  if (toAreaId === anchor) return null;
  return "Circle of Protection：星区内怪物不能离开该区域";
}

export function afterCoveMonsterPositioned(state: GameState): GameState {
  return syncCoveCircleOfProtection(state);
}