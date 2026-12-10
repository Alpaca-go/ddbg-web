import { formalWarrensLevelTwoQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import { ringleadersQuest } from "../../../../data/src/warrens/quests/p006-ringleaders";
import type { GameState } from "../../shared/core/command";
import type { DungeonBattleMonsterCard } from "../../shared/core/dungeon-battle-pack-hooks";
import type { SpawnCard, SpawnPlacement } from "../../shared/core/spawn";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { approvedWarrensCombatCard } from "../monsters/monster-sources";

const { skiver, carrionEater } = ringleadersQuest.objectiveMonsters;
export const skiverSpawn: SpawnCard = { ...skiver, verified: true };

export function ringleadersObjective(d: DungeonState): boolean {
  return (
    formalWarrensLevelTwoQuestIds(d.warrensLevelTwoQuests).some(
      (id) => id === ringleadersQuest.id,
    ) &&
    d.questDistribution?.questId === ringleadersQuest.id &&
    d.monsterPool?.warrensSourceVersion === "level-two-v1" &&
    d.explorationSetup?.dungeonLevel === ringleadersQuest.level &&
    d.rooms.some((room) => room.id === d.position && room.kind === "objective") &&
    d.roomCards?.active?.roomId === d.position &&
    d.roomCards.active.cardId === ringleadersQuest.setAsideRoomCardId
  );
}

export function prepareRingleadersDeck(deck: readonly SpawnCard[]) {
  const carrion = deck.find((card) => card.cardId === carrionEater.cardId);
  if (!carrion) return null;
  return [skiverSpawn, carrion, ...deck.filter((card) => card !== carrion)];
}

export function skipRingleadersLargeMonster(card: SpawnCard): boolean {
  return card.stanceSlots === 2 && card.cardId !== carrionEater.cardId;
}

export function matchesSkiver(spawn: SpawnPlacement) {
  return (
    spawn.instanceId === skiver.instanceId &&
    spawn.cardId === skiver.cardId &&
    spawn.edge === skiver.edge &&
    spawn.stanceSlots === skiver.stanceSlots &&
    spawn.stance === "support"
  );
}

export function ringleadersDeploymentMatches(d: DungeonState): boolean {
  const monsters = d.monsterPool?.active?.monsters;
  return (
    ringleadersObjective(d) &&
    monsters?.length === 3 &&
    monsters.some(matchesSkiver) &&
    monsters.some(
      ({ cardId, stance, stanceSlots }) =>
        cardId === carrionEater.cardId && stance === "aggressive" && stanceSlots === 2,
    ) &&
    monsters.some(({ stance, stanceSlots }) => stance === "ranged" && stanceSlots === 1)
  );
}

export function ringleadersOutsidePoolIds(d: DungeonState): readonly string[] {
  const active = d.monsterPool?.active;
  return ringleadersObjective(d) &&
    active?.roomId === d.position &&
    active.monsters.some(matchesSkiver)
    ? [skiver.instanceId]
    : [];
}

export function prepareRingleadersBattleCatalog(
  d: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalog: readonly DungeonBattleMonsterCard[],
) {
  if (!ringleadersOutsidePoolIds(d).length || !spawns.some(matchesSkiver)) return null;
  return prepareSkiverBattleCatalog(catalog);
}

export function prepareSkiverBattleCatalog(catalog: readonly DungeonBattleMonsterCard[]) {
  const card = approvedWarrensCombatCard(skiver.cardId);
  if (
    card.level !== skiver.level ||
    !card.type_position_tags?.includes("Back") ||
    card.type_position_tags.includes("Large")
  )
    throw new Error("Swine Skiver 战斗目录的等级、部署方向或体型不符");
  return {
    cards: [...catalog.filter((entry) => entry.id !== skiver.cardId), card],
    allowsForced: (spawn: SpawnPlacement, entry: DungeonBattleMonsterCard) =>
      matchesSkiver(spawn) && entry === card,
  };
}

export function ringleadersSkiverDefeated({ dungeon, battle }: GameState): boolean {
  return (
    !!dungeon &&
    ringleadersOutsidePoolIds(dungeon).length > 0 &&
    battle?.entities.some(
      (entity) =>
        entity.side === "monster" &&
        entity.id === skiver.instanceId &&
        entity.monsterCardId === skiver.cardId &&
        entity.dead,
    ) === true
  );
}
