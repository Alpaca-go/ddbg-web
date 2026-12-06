import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { SkillTargetSide } from "../../../core/heroes/hero-skill";
import { WEALD_SHRIEKER_HIGHER_CONTENT as higher } from "./shrieker-higher-content";
import { WEALD_SHRIEKER_I_CONTENT as content } from "./shrieker-i-content";
import { buildShriekerICombatCatalog } from "./shrieker-i-projection";
import { readShriekerRuntimeContext } from "./shrieker-shared";

const pairs = () =>
  [content, ...higher.cards].map((c) => ({
    boss: c.faces[0].rawId,
    nest: c.faces[1].rawId,
  }));

/** R-261：只判定 Nest 的额外禁入条件，邻接、容量和飞行由调用方另行核对。 */
export function shriekerINestAllowsEntry(
  entities: readonly BattleEntity[],
  actor: BattleEntity,
  destination: string,
): boolean {
  const pair = pairs().find((p) =>
    entities.some((e) => e.monsterCardId === p.nest && !e.dead && e.areaId === destination),
  );
  if (!pair) return true;
  const nestPresent = entities.some(
    (entity) =>
      entity.side === "monster" &&
      entity.monsterCardId === pair.nest &&
      !entity.dead &&
      entity.areaId === destination,
  );
  return !nestPresent || (actor.side === "monster" && actor.monsterCardId === pair.boss);
}

/** W3：仅返回本次击败 Shrieker 应移除的存活 Nest；不替代共用死亡／姿态清理。 */
export function shriekerINestRemovalIds(
  entities: readonly BattleEntity[],
  defeatedIds: readonly string[],
): string[] {
  return pairs().flatMap((pair) => {
    const defeated = entities.some(
      (e) =>
        e.side === "monster" &&
        e.monsterCardId === pair.boss &&
        e.dead &&
        defeatedIds.includes(e.id),
    );
    return defeated
      ? entities
          .filter((e) => e.side === "monster" && e.monsterCardId === pair.nest && !e.dead)
          .map((e) => e.id)
      : [];
  });
}

export function shriekerICombatActive(state: GameState): boolean {
  const d = state.dungeon,
    b = state.battle;
  return (
    !!b &&
    !b.shriekerISetupHold &&
    !!readShriekerRuntimeContext(state) &&
    d?.contentPacks?.includes("weald") === true &&
    d?.roomCards?.active?.tileId === content.tile.id
  );
}

export function shriekerINestHasNoInitiative(state: GameState, entity: BattleEntity): boolean {
  return (
    shriekerICombatActive(state) &&
    entity.side === "monster" &&
    entity.monsterCardId === readShriekerRuntimeContext(state)!.faces[1].rawId
  );
}

/** W3／R-261：本体三张先攻；Nest 不另占先攻或主动回合。 */
export function expandShriekerIInitiative(
  deck: readonly SkillTargetSide[],
  battle: BattleState,
  state: GameState,
): SkillTargetSide[] {
  if (!shriekerICombatActive(state)) return [...deck];
  const boss = battle.entities.find(
    (e) =>
      e.side === "monster" &&
      !e.dead &&
      e.monsterCardId === readShriekerRuntimeContext(state)!.faces[0].rawId,
  );
  return boss ? [...deck, "monster", "monster"] : [...deck];
}

export function bumpShriekerIActionCount(state: GameState, actorId: string): GameState {
  if (
    !shriekerICombatActive(state) ||
    !state.battle!.entities.some(
      (e) =>
        e.id === actorId && e.monsterCardId === readShriekerRuntimeContext(state)!.faces[0].rawId,
    )
  )
    return state;
  return {
    ...state,
    battle: {
      ...state.battle!,
      shriekerActionsThisRound: (state.battle!.shriekerActionsThisRound ?? 0) + 1,
    },
  };
}

export function shriekerIActionQuotaReached(state: GameState, actorId: string): boolean {
  if (
    !shriekerICombatActive(state) ||
    !state.battle!.entities.some(
      (e) =>
        e.id === actorId && e.monsterCardId === readShriekerRuntimeContext(state)!.faces[0].rawId,
    )
  )
    return true;
  return (state.battle!.shriekerActionsThisRound ?? 0) >= content.abilities.actionsPerRound;
}

/** W3／R-261：本体死亡带走 Nest，共用清理负责事件和姿态补位。 */
export function clearShriekerINest(result: ApplyResult, ids: readonly string[]) {
  const b = result.state.battle;
  const d = result.state.dungeon;
  const context = readShriekerRuntimeContext(result.state);
  if (
    !b ||
    !d?.contentPacks?.includes("weald") ||
    !context ||
    d.imminentThreatDescriptionCardId !== context.abilities.descriptionCardId ||
    d.roomCards?.active?.tileId !== content.tile.id
  )
    return { result, ids };
  const removed = shriekerINestRemovalIds(b.entities, ids);
  if (!removed.length) {
    if (
      d.shriekerBossBattles &&
      b.monsters?.some((c) => c.skills.some((s) => s.shriekerFlight)) &&
      !b.entities.some((e) => !e.dead && e.monsterCardId === context.faces[1].rawId)
    ) {
      return {
        result: {
          ...result,
          state: {
            ...result.state,
            battle: {
              ...b,
              monsters:
                context.level === 1
                  ? buildShriekerICombatCatalog({ nestInPlay: false })
                  : context.catalog(false),
            },
          },
        },
        ids,
      };
    }
    return { result, ids };
  }
  return {
    ids: [...ids, ...removed],
    result: {
      ...result,
      state: {
        ...result.state,
        battle: {
          ...b,
          entities: b.entities.map((e) => (removed.includes(e.id) ? { ...e, dead: true } : e)),
        },
      },
    },
  };
}
