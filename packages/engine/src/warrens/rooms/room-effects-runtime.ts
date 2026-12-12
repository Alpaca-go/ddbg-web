import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../shared/battle/battle-health";
import { passiveDamageWounds } from "../../shared/core/passive";
import { openWarrensAuraChoice } from "./room-actions";
import {
  endAfterCasualties,
  newlyDefeatedIds,
  removeCasualties,
} from "../../shared/dungeon/encounter";
import { gainNegativeQuirk } from "../../shared/core/conditions";
import { statusProjection } from "../../shared/core/status";
import type { HeroSkillResolution, SkillHealthEffect } from "../../core/heroes/hero-skill";
import type { WarrensRoomReviewedEffect } from "../../../../data/src/warrens/rooms/room-effect-catalog";
import { POISONOUS_WATERS } from "../../../../data/src/warrens/rooms/swine-prince-room";
import { BARRICADES } from "../../../../data/src/warrens/rooms/brigand-vvulf-room";
import { readActiveWarrensStygianRoom, readWarrensStygianRule } from "./stygian-room-effects";
import { warrensMechanicsActive } from "../mechanics";
import {
  readActiveWarrensRoomEffect,
  readCompletedWarrensOrdinaryRule,
  warrensRoomEffectActive,
} from "./room-active-effect";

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

export function applyBlightToEntity(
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

function applyPoisonousWaters(
  result: ApplyResult,
  heroId: string,
  path: readonly string[],
): ApplyResult {
  const { state } = result;
  const dungeon = state.dungeon;
  const active = dungeon?.roomCards?.active;
  const rule = POISONOUS_WATERS;
  const hero = state.battle?.entities.find((entity) => entity.id === heroId);
  if (
    !warrensMechanicsActive(state) ||
    dungeon?.bossExpeditionRegion !== "warrens" ||
    active?.cardId !== rule.roomId ||
    active.tileId !== rule.tileId ||
    hero?.side !== "hero" ||
    hero.dead
  )
    return result;

  let current = result;
  for (const area of path) {
    if (!rule.areaIds.some((id) => id === area)) continue;
    current = applyBlightToEntity(
      current.state,
      heroId,
      rule.blightStacks,
      rule.blightDuration,
      "Poisonous Waters",
      current.events,
    );
    if (current.events.some((event) => event.type === "commandRefused")) return current;
  }
  return current;
}

export function applyWarrensBossRoomEntry(
  result: ApplyResult,
  heroId: string,
  path: readonly string[],
): ApplyResult {
  const { state } = result;
  const battle = state.battle;
  const dungeon = state.dungeon;
  const active = dungeon?.roomCards?.active;
  if (active?.cardId !== BARRICADES.roomId) {
    const rule = readPutridSewerageEntryRule(dungeon);
    if (!rule || !warrensMechanicsActive(state)) return applyPoisonousWaters(result, heroId, path);
    let current = result;
    for (const area of path) {
      if (!battle || !areaTagged(battle, area, "warrensPutridSewerage")) continue;
      current = applyPutridSewerage(current, heroId, rule);
      if (current.events.some((event) => event.type === "commandRefused")) break;
    }
    return current;
  }
  const hero = battle?.entities.find(({ id }) => id === heroId);
  const level = dungeon?.explorationSetup?.dungeonLevel;
  if (
    !battle ||
    !warrensMechanicsActive(state) ||
    dungeon?.bossExpeditionRegion !== "warrens" ||
    active.tileId !== BARRICADES.tileId ||
    hero?.side !== "hero" ||
    hero.dead ||
    !level
  )
    return result;
  const healthEffects = path
    .filter((area) => area === BARRICADES.areaId)
    .map((): SkillHealthEffect => ({
      entityId: hero.id,
      side: "hero",
      source: "selfWound",
      effect: { type: "wounds", amounts: [BARRICADES.woundsPerDungeonLevel * level] },
    }));
  if (!healthEffects.length) return result;
  const health = applySkillHealth(
    battle,
    battle.entities,
    { resolution: fixedDamageResolution(hero, "area:Barricades"), healthEffects },
    state.seed,
    battle.rngCursor,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  return {
    state: {
      ...state,
      battle: { ...battle, entities: health.entities, rngCursor: health.rngCursor },
    },
    events: [...result.events, ...health.events],
  };
}

/** 位移结算时是否由怪物技能引起；无 shuffleContinuation 时不猜（R-048）。 */
export function warrensDisplacementFromEnemy(state: GameState): boolean {
  const cont = state.battle?.shuffleContinuation;
  if (!cont || cont.type !== "monsterSkillResolved") return false;
  const actor = state.battle!.entities.find((e) => e.id === cont.actorId);
  return actor?.side === "monster";
}

function readPutridSewerageEntryRule(dungeon: GameState["dungeon"]) {
  return (
    readWarrensStygianRule(dungeon, "putridSewerage") ??
    readCompletedWarrensOrdinaryRule(dungeon, "putridSewerage")
  );
}

function applyPutridSewerage(
  result: ApplyResult,
  entityId: string,
  rule: NonNullable<ReturnType<typeof readPutridSewerageEntryRule>>,
): ApplyResult {
  const { state, events } = result;
  const battle = state.battle!;
  const hero = battle.entities.find((e) => e.id === entityId);
  if (hero?.side !== "hero" || hero.dead) return result;
  const level = state.dungeon?.explorationSetup?.dungeonLevel;
  if ("enterDamagePerLevel" in rule && !level)
    return rejectBattleCommand(state, "Putrid Sewerage 需要地牢等级");
  const damage =
    "enterDamagePerLevel" in rule ? rule.enterDamagePerLevel * level! : rule.enterDamage;
  const health = applySkillHealth(
    battle,
    battle.entities,
    {
      resolution: fixedDamageResolution(hero, "area:warrensPutridSewerage"),
      healthEffects: [
        {
          entityId,
          side: "hero",
          source: "attack",
          effect: {
            type: "wounds",
            amounts: [damage, ...passiveDamageWounds(hero)],
          },
        },
      ],
    },
    state.seed,
    battle.rngCursor,
  );
  if (health.status === "refused") return rejectBattleCommand(state, health.reason);
  return applyBlightToEntity(
    { ...state, battle: { ...battle, entities: health.entities, rngCursor: health.rngCursor } },
    entityId,
    rule.enterBlightStacks,
    rule.enterBlightDuration,
    "warrensPutridSewerage",
    [...events, ...health.events],
  );
}

export function applyWarrensSewageOrWater(
  state: GameState,
  entityId: string,
  fromDisplacement: boolean,
  path?: readonly string[],
): ApplyResult | null {
  if (!warrensMechanicsActive(state) || !fromDisplacement) return null;
  const battle = state.battle!;
  const entity = battle.entities.find((e) => e.id === entityId);
  if (!entity || entity.dead) return null;
  const area = battle.areas.find((a) => a.id === entity.areaId);
  const fromMonster = warrensDisplacementFromEnemy(state);
  const rule =
    readPutridSewerageEntryRule(state.dungeon) ?? readActiveWarrensStygianRoom(state.dungeon)?.rule;
  if (
    rule?.kind === "putridSewerage" ||
    rule?.kind === "toxicSewage" ||
    rule?.kind === "blightedWater"
  ) {
    const source = battle.entities.find((e) => e.id === battle.shuffleContinuation?.actorId);
    let result: ApplyResult = { state, events: [] };
    for (const id of path ?? [entity.areaId]) {
      if (
        rule.kind === "putridSewerage" &&
        entity.side === "hero" &&
        areaTagged(battle, id, "warrensPutridSewerage")
      ) {
        result = applyPutridSewerage(result, entityId, rule);
      }
      if (
        rule.kind === "toxicSewage" &&
        source?.side === "monster" &&
        entity.side === "hero" &&
        areaTagged(battle, id, "warrensToxicSewage")
      ) {
        result = applyBlightToEntity(
          result.state,
          entityId,
          rule.blightStacks,
          rule.blightDuration,
          "warrensToxicSewage",
          result.events,
        );
      }
      if (
        rule.kind === "blightedWater" &&
        source &&
        source.side !== entity.side &&
        areaTagged(battle, id, "warrensBlightedWater")
      ) {
        result = applyBlightToEntity(
          result.state,
          entityId,
          rule.blightStacks,
          rule.blightDuration,
          "warrensBlightedWater",
          result.events,
        );
      }
      if (result.events.some((e) => e.type === "commandRefused")) break;
    }
    return result.state === state && !result.events.length ? null : result;
  }
  if (fromMonster && entity.side === "hero" && area?.warrensToxicSewage) {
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
  if (area?.warrensBlightedWater && fromMonster) {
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
  if (fromMonster && entity.side === "hero" && area?.warrensPutridSewerage) {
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
    const stygian = !!readWarrensStygianRule(state.dungeon, "infectiousMucus");
    const pool = (stygian ? battle.provisions : state.dungeon?.explorationSetup?.provisions) ?? [];
    if (!pool.length) return { state, events: [...events] };
    const [dropped, ...rest] = pool;
    if (!state.dungeon?.explorationSetup) return { state, events: [...events] };
    return {
      state: {
        ...state,
        ...(stygian ? { battle: { ...battle, provisions: rest } } : {}),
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
    actor.side === "hero" &&
    area?.warrensToxicSewage &&
    turn &&
    "actorId" in turn &&
    turn.actorId === actorId
  ) {
    const effect =
      readWarrensStygianRule(state.dungeon, "toxicSewage") ?? readEffect(state, "toxicSewage");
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

  if (area?.warrensBlightedWater && turn && "actorId" in turn && turn.actorId === actorId) {
    const effect =
      readWarrensStygianRule(state.dungeon, "blightedWater") ?? readEffect(state, "blightedWater");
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

  if (actor.side === "monster" && area?.warrensCorruptingAura) {
    const effect =
      readWarrensStygianRule(state.dungeon, "foulThrone") ?? readEffect(state, "foulThrone");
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

export function applyWarrensFoulThroneBattleStart(state: GameState): ApplyResult {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "foulThrone")) {
    return { state, events: [] };
  }
  const effect =
    readWarrensStygianRule(state.dungeon, "foulThrone") ?? readEffect(state, "foulThrone");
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

export function readWarrensWeaponryRule(dungeon: GameState["dungeon"]) {
  return (
    readWarrensStygianRule(dungeon, "infectedWeaponry") ??
    readCompletedWarrensOrdinaryRule(dungeon, "infectedWeaponry")
  );
}

export function warrensRoomAttackBonus(state: GameState, actorId: string): number {
  const rule = readWarrensWeaponryRule(state.dungeon);
  const battle = state.battle;
  const actor = battle?.entities.find((e) => e.id === actorId);
  if (
    !rule ||
    !battle ||
    actor?.side !== "monster" ||
    !warrensMechanicsActive(state) ||
    !areaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return 0;
  return "bonusDamagePerLevel" in rule
    ? rule.bonusDamagePerLevel * (state.dungeon?.explorationSetup?.dungeonLevel ?? 0)
    : rule.bonusDamage;
}

export function adjustWarrensMonsterSkillHealthEffects(
  state: GameState,
  actorId: string,
  healthEffects: readonly SkillHealthEffect[],
): readonly SkillHealthEffect[] {
  if (!warrensMechanicsActive(state) || !warrensRoomEffectActive(state, "infectedWeaponry"))
    return healthEffects;
  const effect = readEffect(state, "infectedWeaponry");
  if (!effect) return healthEffects;
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  if (
    !actor ||
    actor.side !== "monster" ||
    !areaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return healthEffects;
  if (readWarrensWeaponryRule(state.dungeon)) return healthEffects;
  return healthEffects.map((row) => {
    if (row.side !== "hero" || row.effect.type !== "wounds" || row.effect.amounts[0] === undefined)
      return row;
    return {
      ...row,
      effect: {
        ...row.effect,
        amounts: [row.effect.amounts[0] + effect.bonusDamage, ...row.effect.amounts.slice(1)],
      },
    };
  });
}

export function addWarrensWeaponryBleed(
  state: GameState,
  actorId: string,
  resolution: HeroSkillResolution,
): HeroSkillResolution {
  const dungeon = state.dungeon;
  const battle = state.battle;
  if (
    !dungeon?.warrensGameplayRules ||
    !battle ||
    !warrensMechanicsActive(state) ||
    resolution.damageDealt === null
  )
    return resolution;
  const rule = readWarrensWeaponryRule(dungeon);
  const actor = battle.entities.find((e) => e.id === actorId);
  const target = battle.entities.find((e) => e.id === resolution.targetId);
  if (
    !rule ||
    actor?.side !== "monster" ||
    target?.side !== "hero" ||
    !areaTagged(battle, actor.areaId, "warrensInfectedWeaponry")
  )
    return resolution;
  return {
    ...resolution,
    targetStatusEffects: [
      ...(resolution.targetStatusEffects ?? []),
      ...Array.from({ length: rule.bleedStacks }, () => ({
        kind: "bleed" as const,
        amount: 1,
        duration: rule.bleedDuration,
      })),
    ],
  };
}

/** 旧命令日志的位移后效果。新战役随命中的攻击一起结算。 */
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
  const bleed = readWarrensStygianRule(state.dungeon, "infectedWeaponry") ?? effect;
  const resolution = fixedDamageResolution(target, "area:warrensInfectedWeaponry");
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...resolution,
        targetStatusEffects: Array.from({ length: bleed.bleedStacks }, () => ({
          kind: "bleed" as const,
          amount: 1,
          duration: bleed.bleedDuration,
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
        message: `Infected Weaponry：目标 ${bleed.bleedStacks}×流血 ${bleed.bleedDuration}t`,
      },
    ],
  };
}
