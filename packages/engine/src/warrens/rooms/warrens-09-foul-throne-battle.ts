import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { gainNegativeQuirk } from "../../shared/core/conditions";
import { statusProjection } from "../../shared/core/status";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import { warrensMechanicsActive } from "../mechanics";
import { openWarrensAuraChoice } from "./room-actions";
import { readCompletedWarrensOrdinaryRule, warrensRoomEffectActive } from "./room-active-effect";
import { readWarrensRoomEffect } from "./room-effect-helpers";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function applyWarrensFoulThroneBattleStart(state: GameState): ApplyResult {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "foulThrone")) {
    return { state, events: [] };
  }
  const effect =
    readWarrensStygianRule(state.dungeon, "foulThrone") ??
    readWarrensRoomEffect(state, "foulThrone");
  if (!effect) return { state, events: [] };
  const battle = state.battle!;
  const deck = battle.encounter?.deck;
  if (!deck?.length) return { state, events: [] };
  const heroFirst = deck[0] === "hero";
  let entities = battle.entities;
  const events: GameEvent[] = [];
  if (heroFirst) {
    for (const entity of entities) {
      if (entity.dead || entity.side !== "hero") continue;
      const stacks = [
        ...(entity.statusStacks ?? []),
        { kind: "buff" as const, remaining: effect.heroBuffDuration },
      ];
      entities = entities.map((e) =>
        e.id === entity.id
          ? { ...e, statusStacks: stacks, ...statusProjection(stacks, e.innateProtection) }
          : e,
      );
    }
    events.push({
      type: "passiveTriggered",
      entityId: entities.find((e) => e.side === "hero" && !e.dead)?.id ?? "battle",
      trigger: "warrensSneakAttack",
      message: `Sneak Attack!：英雄先攻，全体英雄增益 ${effect.heroBuffDuration}t`,
    });
  }
  if (!heroFirst) {
    for (const entity of entities) {
      if (entity.dead || entity.side !== "monster") continue;
      const stacks = [
        ...(entity.statusStacks ?? []),
        { kind: "debuff" as const, remaining: effect.monsterDebuffDuration },
      ];
      entities = entities.map((e) =>
        e.id === entity.id
          ? { ...e, statusStacks: stacks, ...statusProjection(stacks, e.innateProtection) }
          : e,
      );
    }
    events.push({
      type: "passiveTriggered",
      entityId: entities.find((e) => e.side === "monster" && !e.dead)?.id ?? "battle",
      trigger: "warrensSneakAttack",
      message: `Sneak Attack!：怪物先攻，怪物减益 ${effect.monsterDebuffDuration}t`,
    });
  }
  return {
    state: { ...state, battle: { ...battle, entities } },
    events,
  };
}

export function endTurnFoulThrone(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  const area = battle.areas.find((a) => a.id === actor?.areaId);
  if (!actor || actor.dead || !area?.warrensCorruptingAura) return null;

  if (actor.side === "hero") {
    const pool = battle.conditions;
    if (!pool) return rejectBattleCommand(state, "Corrupting Aura 需要怪癖池");
    const dHero = state.dungeon?.heroes?.find((h) => h.id === actorId);
    const ordinary = readCompletedWarrensOrdinaryRule(state.dungeon, "foulThrone");
    const quirkIds = (ordinary ? actor.quirkIds : dHero?.quirkIds) ?? [];
    const hasNegative = quirkIds.some((id) =>
      pool.quirks.some((q) => q.id === id && q.polarity === "negative"),
    );
    const stygian = !!readWarrensStygianRule(state.dungeon, "foulThrone");
    if (!stygian && hasNegative) return { state, events: [...events] };
    const gained = gainNegativeQuirk(
      pool,
      battle.entities.filter((e) => e.side === "hero"),
      actorId,
      state.seed,
      battle.rngCursor,
    );
    if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
    const result: ApplyResult = {
      state: {
        ...state,
        battle: {
          ...battle,
          conditions: gained.pool,
          rngCursor: gained.cursor,
          entities: battle.entities.map((e) => gained.heroes.find((h) => h.id === e.id) ?? e),
        },
      },
      events: [
        ...events,
        {
          type: "passiveTriggered",
          entityId: actorId,
          trigger: "warrensCorruptingAura",
          message: `Corrupting Aura：获得负面怪癖 ${gained.quirkId}`,
        },
      ],
    };
    if (!stygian && !ordinary) return result;
    if (gained.replaceOptions) return openWarrensAuraChoice(result, actorId, gained.replaceOptions);
    const removed = removeCasualties(
      result,
      newlyDefeatedIds(battle, result.state.battle!.entities),
    );
    return endAfterCasualties(removed) ?? removed;
  }

  const effect =
    readWarrensStygianRule(state.dungeon, "foulThrone") ??
    readWarrensRoomEffect(state, "foulThrone");
  if (!effect) return null;
  const others = battle.entities.filter((e) => e.side === "monster" && !e.dead && e.id !== actorId);
  if (!others.length) return { state, events: [...events] };
  let next = state;
  let nextEvents = [...events];
  for (const m of others) {
    const stacks = [
      ...(m.statusStacks ?? []),
      { kind: "buff" as const, remaining: effect.monsterAuraBuffDuration },
    ];
    const entities = next.battle!.entities.map((e) =>
      e.id === m.id
        ? { ...e, statusStacks: stacks, ...statusProjection(stacks, e.innateProtection) }
        : e,
    );
    next = { ...next, battle: { ...next.battle!, entities } };
    nextEvents = [
      ...nextEvents,
      {
        type: "passiveTriggered",
        entityId: m.id,
        trigger: "warrensCorruptingAura",
        message: `Corrupting Aura：其余怪物增益 ${effect.monsterAuraBuffDuration}t`,
      },
    ];
  }
  return { state: next, events: nextEvents };
}
