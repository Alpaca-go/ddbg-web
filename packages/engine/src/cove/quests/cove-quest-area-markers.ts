import type { BattleArea } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

/**
 * 任务层特殊格（不翻 geometryVerified）。
 * 来源：room_tile_geometry printedSpecialAreas + 2026-12-01 印刷核对面。
 */
const COVE_RED_STAR_PURIFY: Readonly<Record<string, readonly string[]>> = {
  /** Eldritch Augmentation：Circle of Protection，红无字母 → 区 B */
  "room:cove:01": ["B"],
  /** Temple of the Deep One：Echo of the Deep 主厅左上红星 → 区 D */
  "room:cove:09": ["D"],
};

const COVE_RED_STAR_TAINTED_ROOM5: readonly string[] = ["A", "B"];

const COVE_OLD_STORAGE_SEARCH: Readonly<Record<string, readonly string[]>> = {
  /** Shipwreck Old Storage 绿星 → B/D/I/K */
  "room:cove:07": ["B", "D", "I", "K"],
};

const COVE_SAMPLE_A: Readonly<Record<string, readonly string[]>> = {
  "room:cove:02": ["A"],
  "room:cove:05": ["A"],
  "room:cove:08": ["A"],
};

function objectiveRoom(d: DungeonState): boolean {
  return d.rooms.find((r) => r.id === d.position)?.kind === "objective";
}

function redStarAreas(
  d: Pick<DungeonState, "contentPacks" | "questDistribution">,
  cardId: string,
): readonly string[] | null {
  if (coveQuestActive(d, "quest:cove:p005") && cardId in COVE_RED_STAR_PURIFY)
    return COVE_RED_STAR_PURIFY[cardId]!;
  if (coveQuestActive(d, "quest:cove:p015")) {
    if (cardId === "room:cove:05") return COVE_RED_STAR_TAINTED_ROOM5;
    if (cardId in COVE_RED_STAR_PURIFY) return COVE_RED_STAR_PURIFY[cardId]!;
  }
  return null;
}

export function applyCoveQuestBattleAreaMarkers(
  d: Pick<DungeonState, "contentPacks" | "questDistribution" | "rooms" | "position">,
  areas: readonly BattleArea[],
  activeCardId: string | undefined,
): readonly BattleArea[] {
  if (!covePackSelected(d.contentPacks) || !objectiveRoom(d as DungeonState) || !activeCardId)
    return areas;
  const red = redStarAreas(d, activeCardId);
  const search = coveQuestActive(d, "quest:cove:p014")
    ? COVE_OLD_STORAGE_SEARCH[activeCardId]
    : undefined;
  return areas.map((area) => {
    let patch: Partial<BattleArea> = {};
    if (coveQuestActive(d, "quest:cove:p001") && COVE_SAMPLE_A[activeCardId]?.includes(area.id)) {
      patch = { ...patch, coveSampleAreaA: true };
    }
    if (red?.includes(area.id)) patch = { ...patch, coveRedStar: true };
    if (search?.includes(area.id)) patch = { ...patch, coveSearchArea: true };
    return Object.keys(patch).length ? { ...area, ...patch } : area;
  });
}
