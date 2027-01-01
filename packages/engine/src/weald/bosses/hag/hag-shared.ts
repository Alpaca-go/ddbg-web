import { sameJsonValue } from "../../../shared/core/stable-json";
import type { GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import {
  HAG_I_SCRIPT_ID,
  HAG_I_COMBAT_MONSTER_CARD_ID,
  HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID,
  HAG_I_CAULDRON_FULL_MONSTER_CARD_ID,
} from "./hag-i";
import { buildHagICombatCatalog, projectHagCombatFaces } from "./hag-i-projection";
import { bossEnabledForPacks } from "../../../../../data/src/shared/content-packs";
import { FACE_THE_THREAT_QUEST_ID } from "../../../core/bosses/quest-script";
import { WEALD_HAG_HIGHER_CONTENT as content } from "./hag-higher-content";

export interface HagCaptiveContext {
  readonly scriptId: string;
  readonly matchesEncounter: (state: GameState) => boolean;
  readonly hagId: string;
  readonly emptyId: string;
  readonly fullId: string;
  readonly catalog: readonly MonsterCardView[];
}

export const hagIContext = (): HagCaptiveContext => ({
  scriptId: HAG_I_SCRIPT_ID,
  matchesEncounter: (state) => resolveEncounterBossScriptId(state) === HAG_I_SCRIPT_ID,
  hagId: HAG_I_COMBAT_MONSTER_CARD_ID,
  emptyId: HAG_I_CAULDRON_EMPTY_MONSTER_CARD_ID,
  fullId: HAG_I_CAULDRON_FULL_MONSTER_CARD_ID,
  catalog: buildHagICombatCatalog(),
});

export function hagHigherContext(level: 2 | 3) {
  const card = content.cards.find((c) => c.level === level)!;
  const hagId = card.faces[0]!.rawId;
  const emptyId = card.faces[1]!.rawId;
  const fullId = `${emptyId}:back`;
  return {
    scriptId: `boss:weald:hag:${level}` as const,
    matchesEncounter: (state: GameState) => {
      const d = state.dungeon;
      const scriptId = `boss:weald:hag:${level}` as const;
      return (
        d?.activeBossThreatScriptId === scriptId &&
        bossEnabledForPacks(d.contentPacks, scriptId) &&
        d.questDistribution?.questId === FACE_THE_THREAT_QUEST_ID &&
        d.campaignLevel === level &&
        d.imminentThreatDescriptionCardId === card.abilities.descriptionCardId
      );
    },
    hagId,
    emptyId,
    fullId,
    catalog: projectHagCombatFaces(card.faces, { hag: hagId, empty: emptyId, full: fullId }),
  };
}

/** 独立高等级战斗接线；不放宽 Face the Threat 正式出征准入。 */
export function readHagRuntimeContext(state: GameState): HagCaptiveContext | null {
  if (resolveEncounterBossScriptId(state) === HAG_I_SCRIPT_ID) return hagIContext();
  const active = state.dungeon?.activeBossThreatScriptId;
  const level = active === "boss:weald:hag:2" ? 2 : active === "boss:weald:hag:3" ? 3 : null;
  if (!level) return null;
  const context = hagHigherContext(level);
  if (!context.matchesEncounter(state)) return null;
  return context.catalog.every((expected) =>
    state.battle?.monsters?.some(
      (card) => card.id === expected.id && sameJsonValue(card, expected),
    ),
  )
    ? context
    : null;
}
