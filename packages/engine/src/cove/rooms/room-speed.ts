import type { BattleEntity } from "../../shared/battle/battle";
import type { GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveMechanicsActive } from "../mechanics";
import { readActiveCoveRoomEffect } from "./room-active-effect";

function twinEffect(
  d: DungeonState | undefined,
): Extract<CoveRoomReviewedEffect, { kind: "twinIdols" }> | undefined {
  const e = readActiveCoveRoomEffect(d);
  return e?.kind === "twinIdols" ? e : undefined;
}

function seaEffect(
  d: DungeonState | undefined,
): Extract<CoveRoomReviewedEffect, { kind: "seaRites" }> | undefined {
  const e = readActiveCoveRoomEffect(d);
  return e?.kind === "seaRites" ? e : undefined;
}

export function coveEffectiveHeroSpeed(
  state: GameState,
  entity: BattleEntity,
  baseSpeed: number,
): number {
  const battle = state.battle!;
  const d = state.dungeon;
  if (!coveMechanicsActive(state)) return baseSpeed;
  const area = battle.areas.find((a) => a.id === entity.areaId);
  if (!area) return baseSpeed;
  let speed = baseSpeed;
  const twin = twinEffect(d);
  if (twin && area.coveRunningWater) {
    speed = twin.heroSpd === 0 ? 0 : speed + twin.heroSpd;
  }
  const sea = seaEffect(d);
  if (sea && area.coveSeaWaters) speed = Math.max(1, speed - 1);
  return Math.max(0, speed);
}

export function coveSeaWatersAccuracyPenalty(state: GameState, entity: BattleEntity): number {
  if (!coveMechanicsActive(state)) return 0;
  const sea = seaEffect(state.dungeon);
  if (!sea || sea.seaAccPenalty === 0) return 0;
  const area = state.battle!.areas.find((a) => a.id === entity.areaId);
  return area?.coveSeaWaters ? sea.seaAccPenalty : 0;
}

export function coveEffectiveMonsterSpeed(
  state: GameState,
  entity: BattleEntity,
  cardSpeed: number,
): number {
  if (!coveMechanicsActive(state)) return cardSpeed;
  const twin = twinEffect(state.dungeon);
  if (!twin) return cardSpeed;
  const area = state.battle!.areas.find((a) => a.id === entity.areaId);
  if (!area?.coveRunningWater) return cardSpeed;
  const card = state.battle!.monsters?.find((m) => m.id === entity.monsterCardId) as
    { readonly location?: string } | undefined;
  if (card?.location !== "cove" && entity.monsterCardId?.split(":")[1] !== "cove") return cardSpeed;
  return cardSpeed + twin.monsterSpd;
}
