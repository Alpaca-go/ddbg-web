import { vvulfIContent } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import { readEffectiveBossThreatScriptId } from "../../../core/bosses/threat-campaign";
import { applyBattleSkillStatuses } from "../../../shared/battle/battle-skill-status";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { fixedDamageResolution } from "../../../shared/battle/battle-fixed-damage";
import type { ApplyResult } from "../../../shared/core/command";
import type { DungeonState } from "../../../shared/dungeon/dungeon";
import { readExpeditionRoomRegion } from "../../../shared/dungeon/expedition-room-catalog";

export const VVULF_I_SCRIPT_ID = "boss:warrens:brigandVvulf:1" as const;

function vvulfIThreatActive(d: DungeonState): boolean {
  return (
    (d.campaignLevel ?? 1) === 1 &&
    d.imminentThreatDescriptionCardId === vvulfIContent.abilities.descriptionCardId &&
    readEffectiveBossThreatScriptId(d) === VVULF_I_SCRIPT_ID
  );
}

export function vvulfIUpgradeSurcharge(d: DungeonState | undefined): number {
  return d && vvulfIThreatActive(d)
    ? vvulfIContent.abilities.threats.hamlet.upgradeGoldIncrease
    : 0;
}

export function applyVvulfIBrigandAmbush(
  result: ApplyResult,
  spawnedCardIds: readonly string[],
): ApplyResult {
  const { state } = result;
  const { battle, dungeon } = state;
  const rule = vvulfIContent.abilities.threats.dungeon;
  if (
    !battle ||
    !dungeon ||
    !vvulfIThreatActive(dungeon) ||
    readExpeditionRoomRegion(dungeon) !== "warrens" ||
    !rule.monsterCardIds.some((id) => spawnedCardIds.includes(id))
  )
    return result;
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    battle.entities
      .filter(({ side, dead }) => side === "hero" && !dead)
      .map((hero) => ({
        ...fixedDamageResolution(hero, "threat:Brigand Ambush"),
        targetStatusEffects: [{ kind: "mark", duration: rule.markDuration }],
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
