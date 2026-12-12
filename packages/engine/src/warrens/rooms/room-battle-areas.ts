import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import type { BattleArea } from "../../shared/battle/battle";
import {
  readActiveWarrensStygianRoom,
  type WarrensStygianRoomContext,
} from "./stygian-room-effects";
import { readActiveWarrensRoomEffect, readWarrensRoomCardNumber } from "./room-active-effect";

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
  d: WarrensStygianRoomContext | undefined,
): readonly BattleArea[] {
  const page = readWarrensRoomCardNumber(d);
  const effect = readActiveWarrensRoomEffect(d);
  if (!page || !effect) return areas;
  const rule = readActiveWarrensStygianRoom(d)?.rule;
  const projected =
    rule?.kind === "rottenFoodStore"
      ? tagAreas(areas, rule.areaIds, { warrensRottenFoodStore: true })
      : applyWarrensRoomEffectToAreas(areas, effect);
  if (effect.kind === "trashSearch" && (rule?.kind === "trashSearch" || d?.warrensGameplayRules))
    return tagAreas(projected, [effect.areaId], { warrensTrashSearchAction: true });
  if (
    effect.kind === "putridSewerage" &&
    (rule?.kind === "putridSewerage" || d?.warrensGameplayRules)
  )
    return tagAreas(projected, [effect.shiniesAreaId], { warrensShiniesAction: true });
  return rule?.kind === "infectiousMucus" && effect.kind === "infectiousMucus"
    ? tagAreas(projected, effect.areaIds, {
        endTurnStress: rule.stressOnHeroTurnEnd,
        endTurnStressName: "Infectious Mucus",
      })
    : projected;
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
