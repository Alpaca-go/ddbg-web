import { rejectBattleCommand } from "../../shared/battle/battle";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applySkillHealth } from "../../shared/battle/battle-health";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { passiveDamageWounds } from "../../shared/core/passive";
import type { SkillHealthEffect } from "../../core/heroes/hero-skill";
import { POISONOUS_WATERS } from "../../../../data/src/warrens/bosses/swine-prince/swine-prince-room";
import { BARRICADES } from "../../../../data/src/warrens/bosses/vvulf/vvulf-room";
import { warrensMechanicsActive } from "../mechanics";
import {
  applyBlightToEntity,
  readWarrensRoomEffect,
  warrensAreaTagged,
  warrensDisplacementFromEnemy,
} from "./room-effect-helpers";
import { readActiveWarrensStygianRoom } from "./stygian-room-effects";
import { endTurnPutridCellar } from "./warrens-01-putrid-cellar-battle";
import { endTurnTheSewage } from "./warrens-02-the-sewage-battle";
import {
  applyPutridSewerage,
  readPutridSewerageEntryRule,
} from "./warrens-05-dumped-shinies-battle";
import { endTurnTheGutter } from "./warrens-08-the-gutter-battle";
import { endTurnFoulThrone } from "./warrens-09-foul-throne-battle";

export { applyBlightToEntity, warrensDisplacementFromEnemy } from "./room-effect-helpers";
export {
  addWarrensWeaponryBleed,
  adjustWarrensMonsterSkillHealthEffects,
  applyWarrensInfectedWeaponryBleed,
  readWarrensWeaponryRule,
  warrensRoomAttackBonus,
} from "./warrens-06-rusted-armory-battle";
export { beginMonsterTurnWarrensRottenFood } from "./warrens-07-swinery-battle";
export { applyWarrensFoulThroneBattleStart } from "./warrens-09-foul-throne-battle";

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
      if (!battle || !warrensAreaTagged(battle, area, "warrensPutridSewerage")) continue;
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
        warrensAreaTagged(battle, id, "warrensPutridSewerage")
      ) {
        result = applyPutridSewerage(result, entityId, rule);
      }
      if (
        rule.kind === "toxicSewage" &&
        source?.side === "monster" &&
        entity.side === "hero" &&
        warrensAreaTagged(battle, id, "warrensToxicSewage")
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
        warrensAreaTagged(battle, id, "warrensBlightedWater")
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
    const effect = readWarrensRoomEffect(state, "toxicSewage");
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
    const effect = readWarrensRoomEffect(state, "blightedWater");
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
    const effect = readWarrensRoomEffect(state, "putridSewerage");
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
  return (
    endTurnPutridCellar(state, actorId, events) ??
    endTurnTheSewage(state, actorId, events) ??
    endTurnTheGutter(state, actorId, events) ??
    endTurnFoulThrone(state, actorId, events)
  );
}
