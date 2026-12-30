import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { resolveAttackDamage } from "../../shared/core/attack-damage";
import { readCampaignLevel } from "../../shared/hamlet/campaign-level";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../shared/battle/battle-health";
import { passiveDamageWounds } from "../../shared/core/passive";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";

function lairsEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "lairsInTunnels" }> | undefined {
  const effect = readActiveCoveRoomEffect(state.dungeon);
  return effect?.kind === "lairsInTunnels" ? effect : undefined;
}

function sharpDamageAmount(
  state: GameState,
  effect: Extract<CoveRoomReviewedEffect, { kind: "lairsInTunnels" }>,
) {
  if (effect.sharpDamage === "perDungeonLevel")
    return state.dungeon?.explorationSetup?.dungeonLevel ?? readCampaignLevel(state.dungeon!);
  return effect.sharpDamage;
}

/** 英雄与非 Cove 怪物进入或于 Sharp Stones 结束回合时触发。 */
export function applyCoveSharpStones(state: GameState, entityId: string): ApplyResult | null {
  if (!coveMechanicsActive(state) || !coveRoomEffectActive(state, "lairsInTunnels")) return null;
  const effect = lairsEffect(state);
  if (!effect) return null;
  const battle = state.battle!;
  const entity = battle.entities.find((e) => e.id === entityId);
  const area = battle.areas.find((a) => a.id === entity?.areaId);
  if (!entity || entity.dead || !area?.coveSharpStones) return null;
  if (entity.side === "monster") {
    const card = battle.monsters?.find((m) => m.id === entity.monsterCardId) as
      { readonly location?: string } | undefined;
    if (card?.location === "cove" || entity.monsterCardId?.split(":")[1] === "cove") return null;
  }
  if (!Number.isSafeInteger(entity.life) || entity.life! <= 0)
    return rejectBattleCommand(state, "Sharp Stones 需要已核实 Life");
  const damage = sharpDamageAmount(state, effect);
  const resolution = fixedDamageResolution(entity, "area:coveSharpStones");
  const rolled = resolveAttackDamage(entity, damage, false, entity.protection === true).damageDealt;
  const entities =
    entity.side === "monster" && rolled > 0
      ? battle.entities.map((entry) =>
          entry.id === entityId
            ? {
                ...entry,
                wounds: entry.wounds + rolled,
                dead: entry.wounds + rolled >= entry.life!,
              }
            : entry,
        )
      : battle.entities;
  const health = applySkillHealth(
    battle,
    entities,
    {
      resolution,
      healthEffects:
        rolled > 0 && entity.side === "hero"
          ? [
              {
                entityId,
                side: "hero",
                source: "attack",
                effect: {
                  type: "wounds",
                  amounts: [rolled, ...passiveDamageWounds(entity)],
                },
              },
            ]
          : [],
    },
    state.seed,
    battle.rngCursor,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  const statuses = applyBattleSkillStatuses(
    battle,
    health.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: [
          { kind: "bleed", amount: 3, duration: effect.sharpBleedDuration },
          { kind: "blight", amount: 1, duration: effect.sharpBlightDuration },
        ],
      },
    ],
    state.seed,
    health.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  const nextState: GameState = {
    ...state,
    battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
  };
  const resolved = removeCasualties(
    {
      state: nextState,
      events: [
        {
          type: "passiveTriggered",
          entityId,
          trigger: "coveSharpStones",
          message: `Sharp Stones：伤害 ${damage}、流血 3·${effect.sharpBleedDuration}t、凋零 1·${effect.sharpBlightDuration}t`,
        },
        ...health.events,
        ...statuses.events,
      ],
    },
    newlyDefeatedIds(battle, statuses.entities),
  );
  return endAfterCasualties(resolved) ?? resolved;
}

export function endTurnCoveSharpStones(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const result = applyCoveSharpStones(state, actorId);
  if (!result) return null;
  return { ...result, events: [...events, ...result.events] };
}
