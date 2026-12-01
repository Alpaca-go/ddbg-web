import { readBasicQuest } from "../../../../data/src/core/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";

/** p009 / p013：清理后从旁置候选池摘掉（对齐 Weald p009）。 */
export function readCoveSecuredRoomCardIds(d: DungeonState): readonly string[] {
  if (!covePackSelected(d.contentPacks)) return [];
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("coveObjectiveCoveMonstersOnly" in quest)) return [];
  return d.coveSecuredRoomCardIds ?? [];
}

export function coveObjectiveRoomSecuredTracking(
  d: DungeonState,
  activeCardId: string,
  kind: string | undefined,
  victory: boolean,
  clearsRoom: boolean,
): Pick<DungeonState, "coveSecuredRoomCardIds"> | undefined {
  if (!victory || !clearsRoom || kind !== "objective" || !covePackSelected(d.contentPacks))
    return undefined;
  const quest = readBasicQuest(d.questDistribution);
  if (!quest || !("coveObjectiveCoveMonstersOnly" in quest)) return undefined;
  if (!("setAsideRoomCardIds" in quest)) return undefined;
  const aside: readonly string[] = quest.setAsideRoomCardIds;
  if (!aside.includes(activeCardId)) return undefined;
  return {
    coveSecuredRoomCardIds: [...(d.coveSecuredRoomCardIds ?? []), activeCardId],
  };
}

/** prepareObjectiveRoomBattle 旁置候选：纳入 Cove secured 与 Weald 共用逻辑。 */
export function coveSecuredForObjectiveDraw(d: DungeonState): readonly string[] {
  return readCoveSecuredRoomCardIds(d);
}