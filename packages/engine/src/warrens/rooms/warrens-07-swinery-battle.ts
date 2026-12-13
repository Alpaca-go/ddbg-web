import type { ApplyResult } from "../../shared/core/command";
import { statusProjection } from "../../shared/core/status";
import { warrensMechanicsActive } from "../mechanics";
import { warrensRoomEffectActive } from "./room-active-effect";
import { readWarrensRoomEffect, warrensAreaTagged } from "./room-effect-helpers";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function beginMonsterTurnWarrensRottenFood(
  result: ApplyResult,
  actorId: string,
): ApplyResult | null {
  if (
    !warrensMechanicsActive(result.state) ||
    !warrensRoomEffectActive(result.state, "rottenFoodStore")
  )
    return null;
  const battle = result.state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (!actor || actor.dead || actor.side !== "monster") return null;
  if (!warrensAreaTagged(battle, actor.areaId, "warrensRottenFoodStore")) return null;
  const effect = readWarrensRoomEffect(result.state, "rottenFoodStore");
  if (!effect) return null;
  const extra = readWarrensStygianRule(result.state.dungeon, "rottenFoodStore");
  const stacks = [
    ...(actor.statusStacks ?? []),
    ...(extra ? [{ kind: "buff" as const, remaining: extra.extraBuffDuration }] : []),
    { kind: "buff" as const, remaining: extra?.buffDuration ?? effect.buffDuration },
  ];
  const entities = battle.entities.map((e) =>
    e.id === actorId
      ? { ...e, statusStacks: stacks, ...statusProjection(stacks, e.innateProtection) }
      : e,
  );
  return {
    state: { ...result.state, battle: { ...battle, entities } },
    events: [
      ...result.events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensRottenFoodStore",
        message: `Rotten Food Store：怪物开始回合增益 ${extra?.buffDuration ?? effect.buffDuration}t`,
      },
    ],
  };
}
