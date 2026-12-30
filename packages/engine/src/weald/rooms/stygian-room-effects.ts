import rawWealdStygianRooms from "../../../../data/normalized/extension/weald/stygian_rooms.json";
import {
  wealdStygianRoomsSchema,
  type WealdStygianReviewedEffect,
} from "../../../../data/src/weald/rooms/stygian-rooms";
import type { GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { wealdPackSelected } from "../mechanics";

const wealdStygianRooms = wealdStygianRoomsSchema.parse(rawWealdStygianRooms);

export type ActiveWealdStygianRoom = (typeof wealdStygianRooms.cards)[number];

/** Stygian + Weald 包 + full 规则：按被替换的普通房 id 返回印刷 Stygian 卡（保留牌池身份）。 */
export function readActiveWealdStygianRoom(d: DungeonState): ActiveWealdStygianRoom | undefined {
  if (d.mode !== "stygian" || d.stygianRoomRules !== "full" || !wealdPackSelected(d.contentPacks))
    return undefined;
  const cardId = d.roomCards?.active?.cardId;
  if (!cardId?.startsWith("room:weald:")) return undefined;
  // 只读印刷目录已在模块入口校验。仅复制命中的一张，避免每次查询重复解析整组。
  const room = wealdStygianRooms.cards.find((card) => card.replacesCardId === cardId);
  return room && structuredClone(room);
}

export function wealdStygianEffect<K extends WealdStygianReviewedEffect["kind"]>(
  d: DungeonState | undefined,
  kind: K,
): WealdStygianReviewedEffect | undefined {
  const effect = d ? readActiveWealdStygianRoom(d)?.reviewedEffect : undefined;
  if (!effect || effect.kind !== kind) return undefined;
  return effect;
}

/** 普通 Weald 房效果：标准模式或 Stygian 且目录替换已启用。 */
export function wealdOrdinaryRoomEffectActive(
  state: GameState,
  roomCardId: string,
  effectKind: WealdStygianReviewedEffect["kind"],
): boolean {
  const d = state.dungeon;
  if (!d || d.roomCards?.active?.cardId !== roomCardId) return false;
  if (d.mode === "stygian") return wealdStygianEffect(d, effectKind) !== undefined;
  return true;
}
