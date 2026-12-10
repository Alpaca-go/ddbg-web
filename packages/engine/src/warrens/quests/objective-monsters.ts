import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import { wormSquashQuest } from "../../../../data/src/warrens/quests/p004-worm-squash";
import { ringleadersQuest } from "../../../../data/src/warrens/quests/p006-ringleaders";
import { carrionInfestationQuest } from "../../../../data/src/warrens/quests/p007-carrion-infestation";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { biggerTroublesActive } from "../bosses/flesh/bigger-troubles";
import { wormSquashOutsidePoolIds } from "./p004-worm-squash";
import { ringleadersDeploymentMatches, ringleadersObjective } from "./p006-ringleaders";
import {
  carrionInfestationDeploymentMatches,
  carrionInfestationObjective,
} from "./p007-carrion-infestation";

export function warrensObjectiveHasLocalMonsters(dungeon: DungeonState): boolean {
  if (dungeon.rooms.find((room) => room.id === dungeon.position)?.kind !== "objective")
    return false;
  const quest = readBasicQuest(dungeon.questDistribution);
  return (
    !!quest && "objectiveMonsterLocation" in quest && quest.objectiveMonsterLocation === "warrens"
  );
}

export function warrensObjectiveDeploymentHold(dungeon: DungeonState): string | undefined {
  if (dungeon.rooms.find((room) => room.id === dungeon.position)?.kind !== "objective")
    return undefined;
  if (
    dungeon.questDistribution?.questId === carrionInfestationQuest.id &&
    (!carrionInfestationObjective(dungeon) ||
      (dungeon.monsterPool?.active && !carrionInfestationDeploymentMatches(dungeon)))
  )
    return "Carrion Infestation 的目标房需要一只 Large Carrion Eater 和两只 Carrion Eater";
  if (
    dungeon.questDistribution?.questId === ringleadersQuest.id &&
    (!ringleadersObjective(dungeon) ||
      (dungeon.monsterPool?.active && !ringleadersDeploymentMatches(dungeon)))
  )
    return "Ringleaders 的 09 号目标房需要 Skiver、Large Carrion Eater 和一只普通或小型怪物";
  if (
    dungeon.questDistribution?.questId === wormSquashQuest.id &&
    dungeon.monsterPool?.active &&
    !wormSquashOutsidePoolIds(dungeon).length &&
    !(biggerTroublesActive(dungeon) && dungeon.monsterPool.active.monsters[0]?.stanceSlots === 2)
  )
    return "Worm Squash 的目标房须已部署 II 级 Large Carrion Eater";
  if (
    warrensObjectiveHasLocalMonsters(dungeon) &&
    dungeon.monsterPool?.active?.monsters
      .slice(biggerTroublesActive(dungeon) ? 1 : 0)
      .some(({ cardId }) => !cardId.includes(":warrens:"))
  )
    return "Disarm Them 的目标房只部署 Warrens 当地怪物";
  return undefined;
}
