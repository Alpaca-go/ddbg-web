import { z } from "zod";
import { warrensNormalRoomCardSchema, type WarrensNormalRoomCard } from "./room";

/** 九张普通房进入出征房间牌堆。 */
export const warrensExpeditionRoomPoolSchema = z
  .array(warrensNormalRoomCardSchema)
  .length(9)
  .superRefine((cards, ctx) => {
    const numbers = cards.map((card) => card.number).sort((a, b) => a - b);
    if (numbers.join(",") !== "1,2,3,4,5,6,7,8,9")
      ctx.addIssue({ code: "custom", message: "Warrens 房间牌堆必须完整覆盖 room:warrens:01–09" });
    if (new Set(cards.map((card) => card.id)).size !== 9)
      ctx.addIssue({ code: "custom", message: "Warrens 普通房间不可重复" });
  });

export function warrensExpeditionRoomPool(
  rooms: readonly WarrensNormalRoomCard[],
): WarrensNormalRoomCard[] {
  return warrensExpeditionRoomPoolSchema.parse(rooms);
}
