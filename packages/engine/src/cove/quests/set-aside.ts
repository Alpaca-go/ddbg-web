import { readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import { COVE_CONSUME_SET_ASIDE_ON_CLEAR_IDS } from "../../../../data/src/cove/quests/runtime-quest-flags";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";

function coveConsumeSetAsideQuest(quest: ReturnType<typeof readBasicQuest>): quest is NonNullable<
  typeof quest
> & {
  coveConsumeSetAsideAfterObjective: true;
  setAsideRoomCardIds: readonly string[];
} {
  return (
    !!quest &&
    "coveConsumeSetAsideAfterObjective" in quest &&
    (COVE_CONSUME_SET_ASIDE_ON_CLEAR_IDS as readonly string[]).includes(quest.id)
  );
}

/** p009 / p013：本任务内已用过的旁置目标房，不再进入随机抽取池。 */
export function readCoveSecuredRoomCardIds(d: DungeonState): readonly string[] {
  if (!covePackSelected(d.contentPacks)) return [];
  const quest = readBasicQuest(d.questDistribution);
  if (!coveConsumeSetAsideQuest(quest)) return [];
  return d.coveSecuredRoomCardIds ?? [];
}

/**
 * 遭遇结束（胜利、被迫撤退、按逃跑处理的全灭）时旁置牌离开抽取池；不肃清房间、不改代币（R25）。
 * 仅 p009 / p013；p001/p005/p014 不调用本路径。
 */
export function coveConsumeSetAsideAfterEncounter(
  d: DungeonState,
  activeCardId: string,
  kind: string | undefined,
): Pick<DungeonState, "coveSecuredRoomCardIds"> | undefined {
  if (kind !== "objective" || !covePackSelected(d.contentPacks)) return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!coveConsumeSetAsideQuest(quest)) return undefined;
  if (!quest.setAsideRoomCardIds.some((id) => id === activeCardId)) return undefined;
  const used = d.coveSecuredRoomCardIds ?? [];
  if (used.includes(activeCardId)) return undefined;
  return {
    coveSecuredRoomCardIds: [...used, activeCardId],
  };
}

/** prepareObjectiveRoomBattle 旁置候选：纳入本任务已消耗旁置房。 */
export function coveSecuredForObjectiveDraw(d: DungeonState): readonly string[] {
  return readCoveSecuredRoomCardIds(d);
}

export function coveConsumeSetAsideActive(d: DungeonState): boolean {
  return coveConsumeSetAsideQuest(readBasicQuest(d.questDistribution));
}
