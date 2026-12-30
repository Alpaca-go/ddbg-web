import {
  clearShufflingHorrorCompanions,
  clearMammothCystCompanions,
  clearFinalFormCompanions,
} from "../../core/bosses/darkest/darkest-companions";
import {
  packEntityExcludedFromStanceTrack,
  packIsLivingCombatMonster,
  packPreventsVictoryOnAllMonstersDefeated,
  readPackObjectiveVictoryMessage,
  runPackBeforeRemoveCasualties,
  runPackClearCompanionCasualties,
} from "../core/encounter-pack-hooks";
import { applyAncestor1ImperfectReflectionDeath } from "../../core/bosses/ancestor/ancestor1-reflections-death";
import { withAncestor1ReflectionsGuardState } from "../../core/bosses/ancestor/ancestor1-reflections-guard";
import { clearRuinsBossCompanions } from "../../core/bosses/ruins/ruins-boss-death";
import { applyNecromancerIIIReanimation } from "../../core/bosses/necromancer/necromancer-iii-reanimation";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { closeBattleLoot } from "../trinkets/loot";
import { clearNecromancerICompanions } from "../../core/bosses/necromancer/necromancer-summon";
import { clearFanaticIPyre } from "../../core/bosses/fanatic/fanatic-encounter";
import { STANCES, encounterEvent } from "./encounter-state";

export function finishBattle(
  state: GameState,
  outcome: "victory" | "retreat",
  events: readonly GameEvent[],
  victoryMessage = "怪物全灭，战斗胜利",
): ApplyResult {
  const battle = state.battle!;
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        loot: closeBattleLoot(battle.loot),
        encounter: { ...battle.encounter!, deck: [], turn: { type: "finished", outcome } },
        monsterAction: null,
      },
    },
    events: [
      ...events,
      {
        ...encounterEvent(
          battle,
          "battleFinished",
          outcome === "victory" ? victoryMessage : "第 4 轮结束，被迫撤退",
        ),
        outcome,
      },
    ],
  };
}

/** 只补本次死亡空位；旧尸体保留日志身份，不再占位。 */
export function removeCasualties(result: ApplyResult, ids: readonly string[]): ApplyResult {
  result = runPackBeforeRemoveCasualties(result, ids);
  if (result.events.some((e) => e.type === "commandRefused")) return result;
  ({ result, ids } = clearNecromancerICompanions(result, ids));
  ({ result, ids } = clearFanaticIPyre(result, ids));
  ({ result, ids } = runPackClearCompanionCasualties(result, ids));
  ({ result, ids } = clearRuinsBossCompanions(result, ids));
  ({ result, ids } = clearShufflingHorrorCompanions(result, ids));
  ({ result, ids } = clearMammothCystCompanions(result, ids));
  ({ result, ids } = applyAncestor1ImperfectReflectionDeath(result, ids));
  ({ result, ids } = clearFinalFormCompanions(result, ids));
  const battle = result.state.battle!;
  const casualties = battle.entities.filter((entity) => entity.dead && ids.includes(entity.id));
  if (!casualties.length) {
    const guardedState = withAncestor1ReflectionsGuardState(result.state);
    return guardedState === result.state ? result : { ...result, state: guardedState };
  }
  const removed: ApplyResult = {
    ...result,
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) => {
          if (entity.dead || packEntityExcludedFromStanceTrack(entity)) return entity;
          const position = STANCES.indexOf(entity.stance!);
          const steps = casualties
            .filter(
              (dead) =>
                !packEntityExcludedFromStanceTrack(dead) &&
                dead.side === entity.side &&
                STANCES.indexOf(dead.stance!) < position,
            )
            .reduce((sum, dead) => sum + (dead.side === "hero" ? 1 : dead.stanceSlots!), 0);
          return steps ? { ...entity, stance: STANCES[position - steps]! } : entity;
        }),
      },
    },
    events: [
      ...result.events,
      ...casualties.map((entity) => ({
        ...encounterEvent(battle, "casualtyRemoved", "阵亡角色退出战场，后方角色只在姿态轨补位"),
        actorId: entity.id,
        side: entity.side,
      })),
    ],
  };
  const guardedState = withAncestor1ReflectionsGuardState(removed.state);
  const guarded = guardedState === removed.state ? removed : { ...removed, state: guardedState };
  return applyNecromancerIIIReanimation(guarded, casualties);
}

export function endAfterCasualties(result: ApplyResult): ApplyResult | null {
  const battle = result.state.battle!;
  const monstersDefeated = battle.entities.every((entity) => !packIsLivingCombatMonster(entity));
  if (
    battle.entities.every((entity) => entity.side !== "hero" || entity.dead) &&
    (!battle.hagCauldron || battle.hagCauldron.hero.dead)
  ) {
    return {
      state: {
        ...result.state,
        battle: {
          ...battle,
          loot: closeBattleLoot(battle.loot),
          monsterAction: null,
          encounter: {
            ...battle.encounter!,
            deck: [],
            turn: {
              type: "halted",
              reason: monstersDefeated ? "mutualWipeout" : "heroesDefeated",
              monstersDefeated,
            },
          },
        },
      },
      events: [
        ...result.events,
        {
          ...encounterEvent(
            battle,
            "battleHalted",
            monstersDefeated
              ? "双方同次全灭：停止单场，无胜利或撤退奖励，不自动判战役失败"
              : "英雄全灭，停止单场战斗，等待战役层处理",
          ),
          monstersDefeated,
          haltReason: monstersDefeated ? "mutualWipeout" : "heroesDefeated",
        },
      ],
    };
  }
  const victory = readPackObjectiveVictoryMessage(result.state);
  if (victory !== undefined) return finishBattle(result.state, "victory", result.events, victory);
  return monstersDefeated && !packPreventsVictoryOnAllMonstersDefeated(result.state)
    ? finishBattle(result.state, "victory", result.events)
    : null;
}
