import {
  vvulfIIContent,
  vvulfIIIContent,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { vvulfIContent } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import { readEffectiveBossThreatScriptId } from "../../../core/bosses/threat-campaign";
import { applyBattleSkillStatuses } from "../../../shared/battle/battle-skill-status";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { fixedDamageResolution } from "../../../shared/battle/battle-fixed-damage";
import type { ApplyResult } from "../../../shared/core/command";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { readExpeditionRoomRegion } from "../../../shared/dungeon/expedition-room-catalog";

export const VVULF_I_SCRIPT_ID = "boss:warrens:brigandVvulf:1" as const;

export const VVULF_II_SCRIPT_ID = "boss:warrens:brigandVvulf:2" as const;
export const VVULF_III_SCRIPT_ID = "boss:warrens:brigandVvulf:3" as const;

function readVvulfThreat(d: DungeonState) {
  const level = d.campaignLevel ?? 1;
  const abilities =
    level === 1
      ? vvulfIContent.abilities
      : level === 2 && d.warrensVvulfII
        ? vvulfIIContent.abilities
        : level === 3 && d.warrensVvulfIII
          ? vvulfIIIContent.abilities
          : undefined;
  const scriptId =
    level === 1 ? VVULF_I_SCRIPT_ID : level === 2 ? VVULF_II_SCRIPT_ID : VVULF_III_SCRIPT_ID;
  return abilities &&
    d.imminentThreatDescriptionCardId === abilities.descriptionCardId &&
    readEffectiveBossThreatScriptId(d) === scriptId
    ? abilities.threats
    : undefined;
}

export function vvulfUpgradeSurcharge(d: DungeonState | undefined): number {
  return (d && readVvulfThreat(d)?.hamlet.upgradeGoldIncrease) ?? 0;
}

export function applyVvulfBrigandThreat(
  result: ApplyResult,
  spawnedCardIds: readonly string[],
): ApplyResult {
  const { state } = result;
  const { battle, dungeon } = state;
  const rule = dungeon && readVvulfThreat(dungeon)?.dungeon;
  if (
    !battle ||
    !dungeon ||
    !rule ||
    readExpeditionRoomRegion(dungeon) !== "warrens" ||
    !vvulfIContent.abilities.threats.dungeon.monsterCardIds.some((id) =>
      spawnedCardIds.includes(id),
    )
  )
    return result;
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    battle.entities
      .filter(({ side, dead }) => side === "hero" && !dead)
      .map((hero) => ({
        ...fixedDamageResolution(hero, `threat:${rule.name}`),
        targetStatusEffects: [
          { kind: "mark" as const, duration: rule.markDuration },
          ...("debuffDuration" in rule
            ? [{ kind: "debuff" as const, duration: rule.debuffDuration }]
            : []),
        ],
      })),
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [...result.events, ...statuses.events],
  };
}
