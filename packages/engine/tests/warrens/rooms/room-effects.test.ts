import { describe, expect, it } from "vitest";
import {
  warrensOrdinaryRoomEffects,
  warrensRoomReviewedEffectSchema,
} from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { warrensRoomFileSchema } from "../../../../data/src/warrens/rooms/room";
import rooms from "../../../../data/normalized/extension/warrens/room.json";
import { applyWarrensRoomEffectToAreas } from "../../../src/warrens/rooms/room-battle-areas";

const baseAreas = (ids: string[]) =>
  ids.map((id) => ({
    id,
    capacity: 4,
    elevation: "normal" as const,
    adjacent: ids.filter((x) => x !== id),
  }));

describe("Warrens 房间效果区域标记", () => {
  it("接线房间 normalized 含 runtimeReady 与 reviewedEffect", () => {
    const file = warrensRoomFileSchema.parse(rooms);
    for (const n of [1, 2, 3, 5, 6, 7, 8, 9]) {
      const card = file.cards.find((c) => c.number === n)!;
      expect(card.verifiedEffect?.runtimeReady).toBe(true);
      if (card.verifiedEffect?.runtimeReady) {
        expect(card.verifiedEffect.reviewedEffect).toEqual(warrensOrdinaryRoomEffects[n]);
      }
    }
    const room4 = file.cards.find((c) => c.number === 4)!;
    expect(room4.verifiedEffect?.runtimeReady).toBe(false);
  });

  it("applyWarrensRoomEffectToAreas 标记接线效果", () => {
    const effect1 = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[1]);
    const tagged1 = applyWarrensRoomEffectToAreas(baseAreas(["A", "B"]), effect1);
    expect(tagged1.every((a) => a.warrensInfectiousMucus)).toBe(true);

    const effect2 = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[2]);
    const tagged2 = applyWarrensRoomEffectToAreas(baseAreas(["E", "F", "G", "J", "A"]), effect2);
    expect(tagged2.find((a) => a.id === "E")?.warrensToxicSewage).toBe(true);
    expect(tagged2.find((a) => a.id === "A")?.warrensToxicSewage).toBeUndefined();

    const effect3 = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[3]);
    expect(
      applyWarrensRoomEffectToAreas(baseAreas(["C", "D"]), effect3)[0]?.warrensTrashSearch,
    ).toBe(true);

    const effect5 = warrensRoomReviewedEffectSchema.parse(warrensOrdinaryRoomEffects[5]);
    const tagged5 = applyWarrensRoomEffectToAreas(baseAreas(["B", "D"]), effect5);
    expect(tagged5.find((a) => a.id === "B")?.warrensPutridSewerage).toBe(true);
    expect(tagged5.find((a) => a.id === "B")?.warrensShinies).toBe(true);
  });
});
