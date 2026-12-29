import type { BattleEntity, BattleState } from "../../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../../shared/core/command";
import type { SkillTargetSide } from "../../../core/heroes/hero-skill";
import { shriekerINestRemovalIds } from "./shrieker-nest";
export { shriekerINestAllowsEntry, shriekerINestRemovalIds } from "./shrieker-nest";
import { WEALD_SHRIEKER_I_CONTENT as content } from "./shrieker-i-content";
import { buildShriekerICombatCatalog } from "./shrieker-i-projection";
import { readShriekerRuntimeContext } from "./shrieker-shared";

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

/** W3：本体三张先攻；Nest 不另占先攻或主动回合。 */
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

/** W3：本体死亡带走 Nest，共用清理负责事件和姿态补位。 */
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
