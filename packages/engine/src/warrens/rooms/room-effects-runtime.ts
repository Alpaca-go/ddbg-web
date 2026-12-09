import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../shared/battle/battle-health";
import { passiveDamageWounds } from "../../shared/core/passive";
import { gainNegativeQuirk } from "../../shared/core/conditions";
import { statusProjection } from "../../shared/core/status";
import { nextBattleRoll } from "../../shared/battle/battle-roll";
import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { warrensMechanicsActive } from "../mechanics";
import { readActiveWarrensRoomEffect, warrensRoomEffectActive } from "./room-active-effect";

function readEffect<K extends WarrensRoomReviewedEffect["kind"]>(
  state: GameState,
  kind: K,
): Extract<WarrensRoomReviewedEffect, { kind: K }> | undefined {
  const effect = readActiveWarrensRoomEffect(state.dungeon);
  return effect?.kind === kind
    ? (effect as Extract<WarrensRoomReviewedEffect, { kind: K }>)
    : undefined;
}

function areaTagged(
  battle: NonNullable<GameState["battle"]>,
  areaId: string,
  tag: keyof import("../../shared/battle/battle").BattleArea,
) {
  const area = battle.areas.find((a) => a.id === areaId);
  return area && tag in area && (area as Record<string, unknown>)[tag] === true;
}

function applyBlightToEntity(
  state: GameState,
  entityId: string,
  stacks: number,
  duration: number,
  trigger: string,
  events: readonly GameEvent[],
): ApplyResult {
  const battle = state.battle!;
  const entity = battle.entities.find((e) => e.id === entityId);
  if (!entity || entity.dead) return { state, events: [...events] };
  const resolution = fixedDamageResolution(entity, `area:${trigger}`);
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: Array.from({ length: stacks }, () => ({
          kind: "blight" as const,
          amount: 1,
          duration,
        })),
      },
    ],
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [
      ...events,
      ...statuses.events,
      {
        type: "passiveTriggered",
        entityId,
        trigger,
        message: `${trigger}：${stacks}×腐蚀 ${duration}t`,
      },
    ],
  };
}

export function applyWarrensSewageOrWater(
  state: GameState,
  entityId: string,
  fromShuffle: boolean,
): ApplyResult | null {
  if (!warrensMechanicsActive(state)) return null;
  const battle = state.battle!;
  const entity = battle.entities.find((e) => e.id === entityId);
  if (!entity || entity.dead) return null;
  const area = battle.areas.find((a) => a.id === entity.areaId);
  if (area?.warrensToxicSewage) {
    const effect = readEffect(state, "toxicSewage");
    if (effect)
      return applyBlightToEntity(
        state,
        entityId,
        effect.blightStacks,
        effect.blightDuration,
        "warrensToxicSewage",
        [],
      );
  }
  if (area?.warrensBlightedWater && fromShuffle) {
    const effect = readEffect(state, "blightedWater");
    if (effect)
      return applyBlightToEntity(
        state,
        entityId,
        effect.blightStacks,
        effect.blightDuration,
        "warrensBlightedWater",
        [],
      );
  }
  if (area?.warrensPutridSewerage) {
    const effect = readEffect(state, "putridSewerage");
    if (!effect) return null;
    const resolution = fixedDamageResolution(entity, "area:warrensPutridSewerage");
    const rolled = effect.enterDamage;
    const health =
      entity.side === "hero" && rolled > 0
        ? applySkillHealth(
            battle,
            battle.entities,
            {
              resolution,
              healthEffects: [
                {
                  entityId,
                  side: "hero",
                  source: "attack",
                  effect: { type: "wounds", amounts: [rolled, ...passiveDamageWounds(entity)] },
                },
              ],
            },
            state.seed,
            battle.rngCursor,
          )
        : {
            status: "resolved" as const,
            entities: battle.entities,
            rngCursor: battle.rngCursor,
            events: [],
          };
    if (health.status === "refused") return rejectBattleCommand(state, health.reason);
    return applyBlightToEntity(
      { ...state, battle: { ...battle, entities: health.entities, rngCursor: health.rngCursor } },
      entityId,
      1,
      effect.enterBlightDuration,
      "warrensPutridSewerage",
      health.events,
    );
  }
  return null;
}

export function endTurnWarrensRoomEffects(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  if (!warrensMechanicsActive(state)) return null;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (!actor || actor.dead) return null;
  const area = battle.areas.find((a) => a.id === actor.areaId);
  const turn = battle.encounter?.turn;

  if (actor.side === "hero" && area?.warrensInfectiousMucus) {
    const pool = state.dungeon?.explorationSetup?.provisions ?? [];
    if (!pool.length) return { state, events: [...events] };
    const [dropped, ...rest] = pool;
    if (!state.dungeon?.explorationSetup) return { state, events: [...events] };
    return {
      state: {
        ...state,
        dungeon: {
          ...state.dungeon,
          explorationSetup: {
            ...state.dungeon.explorationSetup,
            provisions: rest,
          },
        },
      },
      events: [
        ...events,
        {
          type: "passiveTriggered",
          entityId: actorId,
          trigger: "warrensInfectiousMucus",
          message: `Infectious Mucus：弃 1 份补给（${dropped!.face}）`,
        },
      ],
    };
  }

  if (
    area?.warrensToxicSewage &&
    (actor.side === "hero" || actor.side === "monster") &&
    turn &&
    "actorId" in turn &&
    turn.actorId === actorId
  ) {
    const effect = readEffect(state, "toxicSewage");
    if (effect)
      return applyBlightToEntity(
        state,
        actorId,
        effect.blightStacks,
        effect.blightDuration,
        "warrensToxicSewageEndTurn",
        events,
      );
  }

  if (
    actor.side === "hero" &&
    area?.warrensBlightedWater &&
    turn &&
    "actorId" in turn &&
    turn.actorId === actorId
  ) {
    const effect = readEffect(state, "blightedWater");
    if (effect)
      return applyBlightToEntity(
        state,
        actorId,
        effect.blightStacks,
        effect.blightDuration,
        "warrensBlightedWaterEndTurn",
        events,
      );
  }

  if (actor.side === "hero" && area?.warrensCorruptingAura) {
    const pool = battle.conditions;
    if (!pool) return rejectBattleCommand(state, "Corrupting Aura 需要怪癖池");
    const dHero = state.dungeon?.heroes?.find((h) => h.id === actorId);
    const quirkIds = dHero?.quirkIds ?? [];
    const hasNegative = quirkIds.some((id) =>
      pool.quirks.some((q) => q.id === id && q.polarity === "negative"),
    );
    if (hasNegative) return { state, events: [...events] };
    const gained = gainNegativeQuirk(
      pool,
      battle.entities.filter((e) => e.side === "hero"),
      actorId,
      state.seed,
      battle.rngCursor,
    );
    if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
    return {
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
  }

  if (actor.side === "monster" && area?.warrensCorruptingAura) {
    const effect = readEffect(state, "foulThrone");
    if (!effect) return null;
    const others = battle.entities.filter(
      (e) => e.side === "monster" && !e.dead && e.id !== actorId,
    );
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

  return null;
}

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
  if (!areaTagged(battle, actor.areaId, "warrensRottenFoodStore")) return null;
  const effect = readEffect(result.state, "rottenFoodStore");
  if (!effect) return null;
  const stacks = [
    ...(actor.statusStacks ?? []),
    { kind: "buff" as const, remaining: effect.buffDuration },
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
        message: `Rotten Food Store：怪物开始回合增益 ${effect.buffDuration}t`,
      },
    ],
  };
}

export function applyWarrensFoulThroneBattleStart(state: GameState): ApplyResult {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "foulThrone")) {
    return { state, events: [] };
  }
  const effect = readEffect(state, "foulThrone");
  if (!effect) return { state, events: [] };
  const battle = state.battle!;
  const die = nextBattleRoll(state.seed, battle.rngCursor);
  const heroFirst = die <= 5;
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
    state: {
      ...state,
      battle: { ...battle, entities, rngCursor: battle.rngCursor + 1 },
    },
    events,
  };
}

export function warrensInfectedWeaponryBonus(
  state: GameState,
  actorId: string,
  baseDamage: number,
): { readonly damage: number; readonly events: readonly GameEvent[] } {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "infectedWeaponry"))
    return { damage: baseDamage, events: [] };
  const effect = readEffect(state, "infectedWeaponry");
  if (!effect) return { damage: baseDamage, events: [] };
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    !areaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return { damage: baseDamage, events: [] };
  return {
    damage: baseDamage + effect.bonusDamage,
    events: [
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensInfectedWeaponry",
        message: `Infected Weaponry：攻击伤害 +${effect.bonusDamage}`,
      },
    ],
  };
}

export function applyWarrensInfectedWeaponryBleed(
  state: GameState,
  actorId: string,
  targetId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "infectedWeaponry"))
    return null;
  const effect = readEffect(state, "infectedWeaponry");
  if (!effect) return null;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    !areaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return null;
  const target = battle.entities.find((e) => e.id === targetId);
  if (!target || target.dead || target.side !== "hero") return null;
  const resolution = fixedDamageResolution(target, "area:warrensInfectedWeaponry");
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: Array.from({ length: effect.bleedStacks }, () => ({
          kind: "bleed" as const,
          amount: 1,
          duration: effect.bleedDuration,
        })),
      },
    ],
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: statuses.entities, rngCursor: statuses.rngCursor },
    },
    events: [
      ...events,
      ...statuses.events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "warrensInfectedWeaponryBleed",
        message: `Infected Weaponry：目标 ${effect.bleedStacks}×流血 ${effect.bleedDuration}t`,
      },
    ],
  };
}
