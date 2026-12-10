import { formalWarrensLevelTwoQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import { baitThemOutQuest } from "../../../../data/src/warrens/quests/p008-bait-them-out";
import type { GameState } from "../../shared/core/command";
import type {
  DungeonBattleFinishContext,
  DungeonBattleMonsterCard,
} from "../../shared/core/dungeon-battle-pack-hooks";
import type { SpawnCard, SpawnPlacement } from "../../shared/core/spawn";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { dungeonProvisionWindow } from "../../shared/dungeon/dungeon-provision-window";
import { biggerTroublesActive } from "../bosses/flesh/bigger-troubles";
import { matchesSkiver, prepareSkiverBattleCatalog, skiverSpawn } from "./p006-ringleaders";

export function baitThemOutActive(d: DungeonState): boolean {
  return (
    d.questDistribution?.questId === baitThemOutQuest.id &&
    formalWarrensLevelTwoQuestIds(d.warrensLevelTwoQuests).some(
      (id) => id === baitThemOutQuest.id,
    ) &&
    d.monsterPool?.warrensSourceVersion === "level-two-v1" &&
    d.explorationSetup?.dungeonLevel === baitThemOutQuest.level
  );
}

export function canBaitSwineSkiver({ dungeon: d, battle }: GameState): boolean {
  return !!(
    d &&
    baitThemOutActive(d) &&
    !battle &&
    d.phase === "ready" &&
    dungeonProvisionWindow(d) &&
    !d.baitThemOutRoomId &&
    !d.roomCards?.active &&
    !d.monsterPool?.active &&
    d.roomCards &&
    d.roomCards.deck?.length !== 0 &&
    d.mustLeaveRoomId !== d.position &&
    d.heroes.every(({ dead }) => !dead) &&
    d.rooms.some(({ id, kind, cleared }) => id === d.position && kind === "empty" && cleared) &&
    d.explorationSetup?.provisions.some(({ face }) => face === "food")
  );
}

export function baitThemOutBattleActive(d: DungeonState): boolean {
  return d.baitThemOutRoomId === d.position && baitThemOutActive(d);
}

export function prepareBaitThemOutDeck(deck: readonly SpawnCard[], roll: number) {
  const reinforcement = baitThemOutQuest.reinforcements.find(
    ({ min, max }) => roll >= min && roll <= max,
  );
  if (!reinforcement) throw new Error("诱敌增援骰点无效");
  const selected = deck
    .filter(({ stanceSlots }) => stanceSlots === 1)
    .slice(0, reinforcement.count);
  const ids = new Set(selected.map(({ instanceId }) => instanceId));
  return {
    selected: [skiverSpawn, ...selected],
    remaining: deck.filter(({ instanceId }) => !ids.has(instanceId)),
    reinforcementCount: reinforcement.count,
  };
}

export function baitThemOutOutsidePoolIds(d: DungeonState): readonly string[] {
  const active = d.monsterPool?.active;
  return baitThemOutBattleActive(d) &&
    active?.roomId === d.position &&
    active.monsters.some((spawn) => matchesSkiver(spawn, biggerTroublesActive(d)))
    ? [skiverSpawn.instanceId]
    : [];
}

export function prepareBaitThemOutBattleCatalog(
  d: DungeonState,
  spawns: readonly SpawnPlacement[],
  catalog: readonly DungeonBattleMonsterCard[],
) {
  return baitThemOutOutsidePoolIds(d).length &&
    spawns.some((spawn) => matchesSkiver(spawn, biggerTroublesActive(d)))
    ? prepareSkiverBattleCatalog(catalog, biggerTroublesActive(d))
    : null;
}

export function recordBaitThemOutKill({ dungeon, battle }: DungeonBattleFinishContext) {
  return baitThemOutOutsidePoolIds(dungeon).length &&
    battle.entities.some(
      ({ id, dead, monsterCardId }) =>
        id === skiverSpawn.instanceId && dead && monsterCardId === skiverSpawn.cardId,
    )
    ? { baitThemOutKills: (dungeon.baitThemOutKills ?? 0) + 1 }
    : {};
}
