import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { warrensOrdinaryRoomEffects } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import type { GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { warrensMechanicsActive } from "../mechanics";

export function readWarrensRoomCardNumber(
  d: WarrensRoomEffectDungeon | undefined,
): number | undefined {
  const cardId = d?.roomCards?.active?.cardId;
  if (!cardId?.startsWith("room:warrens:0")) return undefined;
  const n = Number(cardId.slice("room:warrens:".length));
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n : undefined;
}

type WarrensRoomEffectDungeon = Pick<DungeonState, "contentPacks" | "roomCards">;

export function readActiveWarrensRoomEffect(
  d: WarrensRoomEffectDungeon | undefined,
): WarrensRoomReviewedEffect | undefined {
  const page = readWarrensRoomCardNumber(d);
  if (!page) return undefined;
  return warrensOrdinaryRoomEffects[page];
}

export function warrensRoomEffectActive(
  state: GameState,
  kind: WarrensRoomReviewedEffect["kind"],
): boolean {
  if (!warrensMechanicsActive(state)) return false;
  return readActiveWarrensRoomEffect(state.dungeon)?.kind === kind;
}

/** 核准的普通房完整行为由战役起点记录，供严格回放。 */
export function readCompletedWarrensOrdinaryRule<K extends WarrensRoomReviewedEffect["kind"]>(
  dungeon: import("./stygian-room-effects").WarrensStygianRoomContext | undefined,
  kind: K,
): Extract<WarrensRoomReviewedEffect, { kind: K }> | undefined {
  const effect = dungeon?.warrensGameplayRules && readActiveWarrensRoomEffect(dungeon);
  return effect && effect.kind === kind
    ? (effect as Extract<WarrensRoomReviewedEffect, { kind: K }>)
    : undefined;
}
