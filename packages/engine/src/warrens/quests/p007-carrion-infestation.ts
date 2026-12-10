import { MAGGOT_MONSTER_ID } from "../../../../data/src/core/monsters/ordinary-monster-headers";
import { formalWarrensLevelTwoQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import { carrionInfestationQuest } from "../../../../data/src/warrens/quests/p007-carrion-infestation";
import { rejectBattleCommand, type BattleEntity } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonBattleMonsterCard } from "../../shared/core/dungeon-battle-pack-hooks";
import { monsterShuffleResist } from "../../shared/core/monster-defence";
import type { SpawnCard, SpawnPlacement } from "../../shared/core/spawn";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { WARRENS_LEVEL_ONE_MONSTER_INSTANCES } from "../monsters/monster-pool";
import { biggerTroublesActive } from "../bosses/flesh/bigger-troubles";
import { approvedWarrensCombatCard } from "../monsters/monster-sources";

const { largeCarrionEaterId, carrionEaterId, initialCarrionEaterCount } =
  carrionInfestationQuest.objectiveMonsters;
const initialCarrionEaters = WARRENS_LEVEL_ONE_MONSTER_INSTANCES.filter(
  ({ cardId }) => cardId === carrionEaterId,
).slice(0, initialCarrionEaterCount);

export function carrionInfestationObjective(dungeon: DungeonState): boolean {
  return (
    dungeon.questDistribution?.questId === carrionInfestationQuest.id &&
    formalWarrensLevelTwoQuestIds(dungeon.warrensLevelTwoQuests).some(
      (id) => id === carrionInfestationQuest.id,
    ) &&
    dungeon.monsterPool?.warrensSourceVersion === "level-two-v1" &&
    dungeon.explorationSetup?.dungeonLevel === carrionInfestationQuest.level &&
    dungeon.rooms.some(({ id, kind }) => id === dungeon.position && kind === "objective")
  );
}

export function prepareCarrionInfestationDeck(deck: readonly SpawnCard[]) {
  const large = deck.find(({ cardId }) => cardId === largeCarrionEaterId);
  if (!large || initialCarrionEaters.length !== initialCarrionEaterCount) return null;
  return [large, ...initialCarrionEaters, ...deck.filter((card) => card !== large)];
}

function matchesInitialCarrionEater(spawn: SpawnPlacement) {
  return initialCarrionEaters.some(
    (card) =>
      spawn.instanceId === card.instanceId &&
      spawn.cardId === card.cardId &&
      spawn.edge === card.edge &&
      spawn.stanceSlots === card.stanceSlots,
  );
}

export function carrionInfestationOutsidePoolIds(d: DungeonState): readonly string[] {
  const active = d.monsterPool?.active;
  return carrionInfestationObjective(d) && active?.roomId === d.position
    ? active.monsters.filter(matchesInitialCarrionEater).map(({ instanceId }) => instanceId)
    : [];
}

export function carrionInfestationDeploymentMatches(d: DungeonState): boolean {
  const monsters = d.monsterPool?.active?.monsters;
  if (biggerTroublesActive(d))
    return (
      carrionInfestationObjective(d) &&
      monsters?.[0]?.stanceSlots === 2 &&
      monsters.some(({ cardId }) => cardId === largeCarrionEaterId)
    );
  return (
    monsters?.length === initialCarrionEaterCount + 1 &&
    monsters.some(
      ({ cardId, stanceSlots, stance }) =>
        cardId === largeCarrionEaterId && stanceSlots === 2 && stance === "aggressive",
    ) &&
    carrionInfestationOutsidePoolIds(d).length === initialCarrionEaterCount
  );
}

export function prepareCarrionInfestationBattleCatalog(
  d: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalog: readonly DungeonBattleMonsterCard[],
) {
  if (
    !carrionInfestationDeploymentMatches(d) ||
    (!biggerTroublesActive(d) && !spawns.some(matchesInitialCarrionEater))
  )
    return null;
  const carrion = approvedWarrensCombatCard(carrionEaterId);
  return {
    cards: [...catalog.filter(({ id }) => id !== carrionEaterId), carrion],
    allowsForced: (spawn: SpawnPlacement, card: DungeonBattleMonsterCard) =>
      card === carrion && matchesInitialCarrionEater(spawn),
  };
}

export function replaceCarrionInfestationCasualties(
  result: ApplyResult,
  ids: readonly string[],
): ApplyResult {
  const { dungeon, battle } = result.state;
  if (!dungeon || !battle?.encounter || !carrionInfestationDeploymentMatches(dungeon))
    return result;
  const objectiveIds = new Set(
    dungeon.monsterPool!.active!.monsters.map(({ instanceId }) => instanceId),
  );
  const events = [...result.events];
  const entities: BattleEntity[] = [];
  for (const entity of battle.entities) {
    const successorId =
      entity.monsterCardId === largeCarrionEaterId
        ? carrionEaterId
        : entity.monsterCardId === carrionEaterId
          ? MAGGOT_MONSTER_ID
          : undefined;
    if (
      entity.side !== "monster" ||
      !entity.dead ||
      !ids.includes(entity.id) ||
      !objectiveIds.has(entity.id) ||
      !successorId
    ) {
      entities.push(entity);
      continue;
    }
    const card = battle.monsters?.find(({ id }) => id === successorId);
    if (!card || card.verification.unverified || card.dodge === undefined)
      return rejectBattleCommand(result.state, "Carrion Infestation 缺少替代怪物的战斗卡");
    // 同一实体 ID 代表这条替换链的先攻资格；沿用位置，每次入场重置怪物属性与状态。
    entities.push({
      id: entity.id,
      side: "monster",
      hero: null,
      monsterCardId: card.id,
      life: card.life,
      dodge: card.dodge,
      areaId: entity.areaId,
      stance: entity.stance!,
      stanceSlots: 1,
      shuffleResist: monsterShuffleResist(card),
      wounds: 0,
      skillIds: [],
      guard: false,
      dead: false,
      bleed: [],
      blight: [],
    });
    events.push({
      type: "dungeonUpdated",
      message:
        entity.monsterCardId === largeCarrionEaterId
          ? "Large Carrion Eater 阵亡，原位替换为 Carrion Eater"
          : "Carrion Eater 阵亡，原位替换为 Maggot",
    });
  }
  return events.length === result.events.length
    ? result
    : { ...result, state: { ...result.state, battle: { ...battle, entities } }, events };
}

export function carrionInfestationOnlyMaggotsRemain({ dungeon, battle }: GameState): boolean {
  if (!dungeon || !battle || !carrionInfestationObjective(dungeon)) return false;
  const survivors = battle.entities.filter(({ side, dead }) => side === "monster" && !dead);
  return (
    survivors.length > 0 &&
    survivors.every(({ monsterCardId }) => monsterCardId === MAGGOT_MONSTER_ID)
  );
}
