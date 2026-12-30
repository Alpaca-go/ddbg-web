import type { Command, DungeonState } from "@ddbg/engine";
import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../packages/data/src/warrens/rooms/stygian-rooms";
import {
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  CURRENT_WARRENS_LEVEL_THREE_QUESTS,
} from "../../../../packages/data/src/shared/quests/basic-quests";

function hasWarrensQuests(d: DungeonState) {
  return (
    !!d.contentPacks?.includes("warrens") &&
    !!d.warrensLevelOneQuests &&
    (d.mode !== "stygian" || d.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES)
  );
}

/** 和开局按钮共用同一次判断，旧版来源不自动启用新目录。 */
export function initialThreatCommand(
  d: DungeonState,
): Extract<Command, { type: "establishImminentThreat" }> {
  const packs = d.contentPacks;
  const warrens = hasWarrensQuests(d);
  if (!packs?.includes("core") || !(packs.includes("weald") || packs.includes("cove") || warrens))
    return { type: "establishImminentThreat" };
  return {
    type: "establishImminentThreat",
    locationBosses: true,
    locationSources: true,
    ...(packs.includes("weald")
      ? {
          pounderDungeonThreats: true,
          pounderHamletThreats: true,
          pounderBossBattles: true,
          shriekerBossBattles: true,
          wealdHigherBosses: true,
        }
      : {}),
    ...(warrens ? { warrensLevelOneBosses: true, warrensVvulfI: true } : {}),
  };
}

export function advanceActCommand(d: DungeonState): Extract<Command, { type: "advanceRuinsAct" }> {
  const bosses =
    d.warrensLevelOneBosses &&
    d.bossLocationSources &&
    d.locationBossThreats &&
    d.contentPacks?.includes("warrens");
  const quests = hasWarrensQuests(d);
  return {
    type: "advanceRuinsAct",
    ...(d.campaignLevel === 1 && bosses
      ? { warrensSwinePrinceII: true, warrensFleshII: true, warrensVvulfII: true }
      : {}),
    ...(d.campaignLevel === 1 && quests
      ? { warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS }
      : {}),
    ...(d.campaignLevel === 2 && bosses
      ? { warrensSwinePrinceIII: true, warrensFleshIII: true, warrensVvulfIII: true }
      : {}),
    ...(d.campaignLevel === 2 && quests
      ? { warrensLevelThreeQuests: CURRENT_WARRENS_LEVEL_THREE_QUESTS }
      : {}),
  };
}
