import { sameJsonValue } from "../../../shared/core/stable-json";
import { WEALD_POUNDER_HIGHER_CONTENT as higher } from "./pounder-higher-content";
import corePool from "../../../../../data/normalized/corebox/monster_pool.json";
import pounderCompanions from "../../../../../data/normalized/extension/weald/pounder_companions.json";
import type { GameState } from "../../../shared/core/command";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { bossEnabledForPacks } from "../../../../../data/src/shared/content-packs";
import { WEALD_POUNDER_I_CONTENT as ordinary } from "./pounder-i-content";
import { projectPounderCombatFaces } from "./pounder-i-projection";
import { resolveEncounterBossScriptId } from "../../../core/bosses/encounter-rules";
import { isCampaignExpeditionMode } from "../../../shared/hamlet/campaign-expedition-mode";

export function pounderScriptId(level: 1 | 2 | 3) {
  return `boss:weald:brigandPounder:${level}` as const;
}

export function pounderContextForLevel(level: 1 | 2 | 3) {
  const card = level === 1 ? ordinary : higher.cards.find((c) => c.level === level)!;
  const reinforcement = card.abilities.reinforcements;
  const companionId =
    "fusilierCardId" in reinforcement
      ? reinforcement.fusilierCardId
      : reinforcement.companionCardId;
  const companions =
    "fusiliers" in reinforcement ? reinforcement.fusiliers : reinforcement.companions;
  const source = corePool.cards.find((c) => c.combatCardId === companionId)!;
  const companion = pounderCompanions.cards.find((c) => c.id === companionId)! as MonsterCardView;
  if (
    !source ||
    !companion ||
    companion.verification.unverified ||
    source.pages.length < companions ||
    ![1, 2].includes(source.stanceSlots)
  )
    throw new Error("Pounder 缺少真实核心增援来源");
  return {
    level,
    scriptId: pounderScriptId(level),
    pounderCardId: card.faces[0].rawId,
    matchmanCardId: card.faces[1].rawId,
    description: card.abilities.descriptionCardId,
    ability: card.abilities.combatCardId,
    faces: card.faces,
    catalog: projectPounderCombatFaces(card.faces),
    companion,
    companionCardId: companionId,
    companions,
    companionSize: source.stanceSlots as 1 | 2,
    threats: card.abilities.threats,
  };
}
export function readPounderRuntimeContext(state: GameState) {
  const d = state.dungeon;
  const level = d?.campaignLevel;
  if (
    !d ||
    (level !== 1 && level !== 2 && level !== 3) ||
    d.phase !== "inBattle" ||
    !isCampaignExpeditionMode(d.mode)
  )
    return null;
  const scriptId = pounderScriptId(level);
  if (level === 1)
    return resolveEncounterBossScriptId(state) === scriptId ? pounderContextForLevel(level) : null;
  if (
    !d.wealdHigherBosses ||
    !d.pounderBossBattles ||
    !d.pounderDungeonThreats ||
    !d.pounderHamletThreats ||
    !d.contentPacks?.includes("weald") ||
    d.activeBossThreatScriptId !== scriptId ||
    !bossEnabledForPacks(d.contentPacks, scriptId)
  )
    return null;
  const context = pounderContextForLevel(level);
  if (d.imminentThreatDescriptionCardId !== context.description) return null;
  return context.catalog.every((expected) =>
    state.battle?.monsters?.some((c) => c.id === expected.id && sameJsonValue(c, expected)),
  )
    ? context
    : null;
}
