import type { BattleArea } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

/** 任务层红星：p005 房间 1/9 任意红星；p015 房间 1/9 任意红星、房间 5 的 A/B。 */
const COVE_RED_STAR: Readonly<Record<string, readonly string[] | "all">> = {
  "room:cove:01": "all",
  "room:cove:05": ["A", "B"],
  "room:cove:09": "all",
};

const COVE_SAMPLE_A: Readonly<Record<string, readonly string[]>> = {
  "room:cove:02": ["A"],
  "room:cove:05": ["A"],
  "room:cove:08": ["A"],
};

const COVE_SEARCH_GREEN: Readonly<Record<string, readonly string[]>> = {
  "room:cove:07": ["G"],
};

function objectiveRoom(d: DungeonState): boolean {
  return d.rooms.find((r) => r.id === d.position)?.kind === "objective";
}

export function applyCoveQuestBattleAreaMarkers(
  d: Pick<DungeonState, "contentPacks" | "questDistribution" | "rooms" | "position">,
  areas: readonly BattleArea[],
  activeCardId: string | undefined,
): readonly BattleArea[] {
  if (!covePackSelected(d.contentPacks) || !objectiveRoom(d as DungeonState) || !activeCardId)
    return areas;
  return areas.map((area) => {
    let patch: Partial<BattleArea> = {};
    if (coveQuestActive(d, "quest:cove:p001") && COVE_SAMPLE_A[activeCardId]?.includes(area.id)) {
      patch = { ...patch, coveSampleAreaA: true };
    }
    if (
      (coveQuestActive(d, "quest:cove:p005") || coveQuestActive(d, "quest:cove:p015")) &&
      redStarForCard(activeCardId, area.id)
    ) {
      patch = { ...patch, coveRedStar: true };
    }
    if (coveQuestActive(d, "quest:cove:p014") && COVE_SEARCH_GREEN[activeCardId]?.includes(area.id)) {
      patch = { ...patch, coveSearchArea: true };
    }
    return Object.keys(patch).length ? { ...area, ...patch } : area;
  });
}

function redStarForCard(cardId: string, areaId: string): boolean {
  const spec = COVE_RED_STAR[cardId];
  if (!spec) return false;
  return spec === "all" || spec.includes(areaId);
}