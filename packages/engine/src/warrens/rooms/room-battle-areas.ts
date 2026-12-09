import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import type { BattleArea } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { readActiveWarrensRoomEffect, readWarrensRoomCardNumber } from "./room-active-effect";

type WarrensRoomEffectDungeon = Pick<DungeonState, "contentPacks" | "roomCards">;

function tagAreas(
  areas: readonly BattleArea[],
  ids: readonly string[],
  patch: Partial<BattleArea>,
): readonly BattleArea[] {
  const set = new Set(ids);
  return areas.map((area) => (set.has(area.id) ? { ...area, ...patch } : area));
}

export function applyWarrensRoomEffectBattleAreas(
  areas: readonly BattleArea[],
  d: WarrensRoomEffectDungeon | undefined,
): readonly BattleArea[] {
  const page = readWarrensRoomCardNumber(d);
  const effect = readActiveWarrensRoomEffect(d);
  if (!page || !effect) return areas;
  return applyWarrensRoomEffectToAreas(areas, effect);
}

export function applyWarrensRoomEffectToAreas(
  areas: readonly BattleArea[],
  effect: WarrensRoomReviewedEffect,
): readonly BattleArea[] {
  switch (effect.kind) {
    case "infectiousMucus":
      return tagAreas(areas, effect.areaIds, { warrensInfectiousMucus: true });
    case "toxicSewage":
      return tagAreas(areas, effect.areaIds, { warrensToxicSewage: true });
    case "trashSearch":
      return tagAreas(areas, [effect.areaId], { warrensTrashSearch: true });
    case "putridSewerage":
      return tagAreas(
        tagAreas(areas, effect.sewerageAreaIds, { warrensPutridSewerage: true }),
        [effect.shiniesAreaId],
        { warrensShinies: true },
      );
    case "infectedWeaponry":
      return tagAreas(areas, effect.areaIds, { warrensInfectedWeaponry: true });
    case "rottenFoodStore":
      return tagAreas(areas, effect.areaIds, { warrensRottenFoodStore: true });
    case "blightedWater":
      return tagAreas(areas, [effect.areaId], { warrensBlightedWater: true });
    case "foulThrone":
      return tagAreas(areas, [effect.corruptingAuraAreaId], { warrensCorruptingAura: true });
    default:
      return areas;
  }
}
