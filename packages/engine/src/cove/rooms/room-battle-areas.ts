import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import type { BattleArea } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { readActiveCoveRoomEffect, readCoveRoomCardNumber } from "./room-active-effect";

type CoveRoomEffectDungeon = Pick<
  DungeonState,
  "contentPacks" | "mode" | "stygianRoomRules" | "roomCards"
>;

function tagAreas(
  areas: readonly BattleArea[],
  ids: readonly string[],
  patch: Partial<BattleArea>,
): readonly BattleArea[] {
  const set = new Set(ids);
  return areas.map((area) => (set.has(area.id) ? { ...area, ...patch } : area));
}

/** 在活动 Cove 普通房 01–09 上叠加特殊区域标记（不依赖板块 usable）。 */
export function applyCoveRoomEffectBattleAreas(
  areas: readonly BattleArea[],
  d: CoveRoomEffectDungeon | undefined,
): readonly BattleArea[] {
  const page = readCoveRoomCardNumber(d);
  const effect = readActiveCoveRoomEffect(d);
  if (!page || !effect) return areas;
  return applyCoveRoomEffectToAreas(areas, effect);
}

export function applyCoveRoomEffectToAreas(
  areas: readonly BattleArea[],
  effect: CoveRoomReviewedEffect,
): readonly BattleArea[] {
  switch (effect.kind) {
    case "circleOfProtection":
      return tagAreas(areas, [effect.protectionAreaId], { coveCircleOfProtection: true });
    case "deepPool":
      return tagAreas(areas, effect.areaIds, {
        coveDeepPool: true,
        coveDeepPoolStress: effect.turnStartStress,
      });
    case "stash":
      return tagAreas(areas, [effect.areaId], { coveStash: true });
    case "unearth":
      return tagAreas(areas, effect.areaIds, { coveUnearth: true });
    case "twinIdols":
      return tagAreas(
        tagAreas(
          tagAreas(areas, effect.runningWaterAreaIds, { coveRunningWater: true }),
          [effect.cursedIdolAreaId],
          { coveCursedIdol: true },
        ),
        [effect.blessedIdolAreaId],
        { coveBlessedIdol: true },
      );
    case "lairsInTunnels":
      return tagAreas(
        tagAreas(areas, [effect.sharpStonesAreaId], { coveSharpStones: true }),
        [effect.hideoutAreaId],
        { coveHideout: true },
      );
    case "oldStorage":
      return tagAreas(areas, effect.areaIds, { coveOldStorage: true });
    case "seaRites":
      return tagAreas(
        tagAreas(areas, effect.seaWatersAreaIds, { coveSeaWaters: true }),
        effect.riteAreaIds,
        { coveRiteOfTheDeep: true },
      );
    case "echo":
      return tagAreas(areas, [effect.areaId], { coveEcho: true });
    default:
      return areas;
  }
}
