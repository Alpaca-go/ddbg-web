import { isQuestProvisionId, readObjectiveRecoveryProvision } from "../quest/quest-provisions";
import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "./dungeon";

export function readObjectiveRecoveryActions(d: DungeonState): number | undefined {
  const quest = readBasicQuest(d.questDistribution);
  return quest && "objectiveRecoveryActions" in quest ? quest.objectiveRecoveryActions : undefined;
}

export function readObjectiveRecoveryStepLabel(d: DungeonState): string {
  const quest = readBasicQuest(d.questDistribution);
  return quest && "objectiveRecoveryStepLabel" in quest
    ? quest.objectiveRecoveryStepLabel
    : "完成任务目标";
}

/** 仅匹配本房已获胜且仍待指派的目标。离开后的旧记录不影响当前房间。 */
export function hasUnfinishedObjectiveHere(d: DungeonState | undefined): boolean {
  const active = d?.roomResolution;
  return (
    !!d &&
    active?.kind === "objective" &&
    active.roomId === d.position &&
    !active.completed &&
    d.mustLeaveRoomId !== d.position &&
    d.rooms.some(
      (room) =>
        room.id === d.position && room.revealed && room.kind === "objective" && !room.cleared,
    )
  );
}

/** 旧版战斗可能已耗尽任务药水。首个行动已经付费时不能再次要求支付。 */
export function missingObjectivePotion(d: DungeonState) {
  if (
    d.roomResolution?.kind !== "objective" ||
    d.roomResolution.roomId !== d.position ||
    d.roomResolution.completed ||
    !d.explorationSetup
  )
    return false;
  const face = readObjectiveRecoveryProvision(d);
  return (
    !!face &&
    d.roomResolution.actionsRemaining === readObjectiveRecoveryActions(d) &&
    !d.explorationSetup.provisions.some((item) => isQuestProvisionId(item.id) && item.face === face)
  );
}
