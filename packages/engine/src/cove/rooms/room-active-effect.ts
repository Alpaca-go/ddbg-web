import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveOrdinaryRoomEffects } from "../../../../data/src/cove/rooms/room-effect-catalog";
import type { GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { coveMechanicsActive } from "../mechanics";
import { readActiveCoveStygianRoom } from "./stygian-room-effects";

export function readCoveRoomCardNumber(d: CoveRoomEffectDungeon | undefined): number | undefined {
  const cardId = d?.roomCards?.active?.cardId;
  if (!cardId?.startsWith("room:cove:0")) return undefined;
  const n = Number(cardId.slice("room:cove:".length));
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n : undefined;
}

/** 当前战斗应启用的 Cove 房间效果（Stygian 替换优先）。 */
type CoveRoomEffectDungeon = Pick<
  DungeonState,
  "contentPacks" | "mode" | "stygianRoomRules" | "roomCards"
>;

export function readActiveCoveRoomEffect(
  d: CoveRoomEffectDungeon | undefined,
): CoveRoomReviewedEffect | undefined {
  const page = readCoveRoomCardNumber(d);
  if (!page) return undefined;
  const stygian = readActiveCoveStygianRoom(d as DungeonState);
  if (stygian) return stygian.reviewedEffect;
  return coveOrdinaryRoomEffects[page];
}

export function coveRoomEffectActive(
  state: GameState,
  kind: CoveRoomReviewedEffect["kind"],
): boolean {
  if (!coveMechanicsActive(state)) return false;
  const effect = readActiveCoveRoomEffect(state.dungeon);
  return effect?.kind === kind;
}
