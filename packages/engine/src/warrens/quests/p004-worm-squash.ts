import { wormSquashQuest } from "../../../../data/src/warrens/quests/p004-worm-squash";
import type {
  DungeonBattleFinishContext,
  DungeonBattleMonsterCard,
} from "../../shared/core/dungeon-battle-pack-hooks";
import type { SpawnCard, SpawnPlacement } from "../../shared/core/spawn";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { approvedWarrensCombatCard } from "../monsters/monster-sources";

export function wormSquashObjective(d: DungeonState): boolean {
  return (
    d.questDistribution?.questId === wormSquashQuest.id &&
    d.contentPacks?.includes("warrens") === true &&
    d.monsterPool?.location === "warrens" &&
    d.explorationSetup?.dungeonLevel === 1 &&
    d.rooms.some((room) => room.id === d.position && room.kind === "objective") &&
    d.roomCards?.active?.roomId === d.position &&
    d.roomCards.active.cardId === wormSquashQuest.setAsideRoomCardId
  );
}

const { cardId, instanceId, edge, stanceSlots, level } = wormSquashQuest.objectiveMonster;
export const wormSquashSpawn: SpawnCard = { cardId, instanceId, edge, stanceSlots, verified: true };

function matchesSpawn(spawn: SpawnPlacement) {
  return (
    spawn.instanceId === instanceId &&
    spawn.cardId === cardId &&
    spawn.edge === edge &&
    spawn.stanceSlots === stanceSlots &&
    spawn.stance === "aggressive"
  );
}

export function wormSquashOutsidePoolIds(d: DungeonState): readonly string[] {
  const active = d.monsterPool?.active;
  return wormSquashObjective(d) &&
    active?.roomId === d.position &&
    active.monsters.some(matchesSpawn)
    ? [instanceId]
    : [];
}

export function prepareWormSquashBattleCatalog(
  d: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalog: readonly DungeonBattleMonsterCard[],
) {
  if (!wormSquashOutsidePoolIds(d).length || !spawns.some(matchesSpawn)) return null;
  const card = approvedWarrensCombatCard(cardId);
  if (card.level !== level || !card.type_position_tags?.includes("Front"))
    throw new Error("Large Carrion Eater 战斗目录等级或部署方向不符");
  return {
    cards: [...catalog.filter((entry) => entry.id !== cardId), card],
    allowsForced: (spawn: SpawnPlacement, entry: DungeonBattleMonsterCard) =>
      matchesSpawn(spawn) && entry === card,
  };
}

export function recordWormSquashKill({ dungeon, battle }: DungeonBattleFinishContext) {
  if (
    !wormSquashOutsidePoolIds(dungeon).length ||
    !battle.entities.some(
      (entity) =>
        entity.side === "monster" &&
        entity.id === instanceId &&
        entity.monsterCardId === cardId &&
        entity.dead,
    )
  )
    return {};
  return { wormSquashKills: (dungeon.wormSquashKills ?? 0) + 1 };
}
