import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { isLivingCombatMonster } from "../quests/necrotic-fungus";
import {
  DISINFECTION_QUEST_ID,
  INFECTION_OAK_ROOM_CARD_ID,
  isDisinfectionQuest,
} from "../quests/p003-disinfection-quest";
import { fixedDamageResolution } from "../../shared/battle/battle-fixed-damage";
import { applyBattleSkillStatuses } from "../../shared/battle/battle-skill-status";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { finishTurn } from "../../shared/dungeon/encounter-turn-end";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import { wealdStygianEffect } from "./stygian-room-effects";

function disinfectionBattleContext(state: GameState): string | null {
  const d = state.dungeon;
  const b = state.battle;
  if (!d || !b || !isDisinfectionQuest(d)) return "非 Disinfection 任务";
  if (!d.contentPacks?.includes("weald") || !b.wealdMechanics)
    return "消毒需要已启用 Weald 内容包与房间机制";
  const room = d.rooms.find((r) => r.id === d.position);
  if (room?.kind !== "objective") return "消毒仅在 Weald 目标房生效";
  if (d.roomCards?.active?.cardId !== INFECTION_OAK_ROOM_CARD_ID)
    return "当前板块不是 Infected Oak";
  const livingMonsters = b.entities.filter(
    (e) => e.side === "monster" && !e.dead && isLivingCombatMonster(e),
  );
  if (!livingMonsters.length) return "无存活怪物，战斗交互已结束";
  return null;
}

/** UI 与命令执行共用同一份资格判断。 */
function disinfectionProblem(state: GameState, actorId: string): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  const context = disinfectionBattleContext(state);
  if (
    !context &&
    (b?.infectedOakDisinfected ||
      state.dungeon?.disinfectedOakRoomIds?.includes(state.dungeon.position))
  )
    return "本场橡树已消毒";
  if (
    context ||
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 1 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    hero.side !== "hero" ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.areas.find((a) => a.id === hero.areaId)?.poisonousRoots
  )
    return context ?? "消毒需要当前英雄在 Poisonous Roots 星区、至少 1 行动且仍有存活敌人";
  if (!b.provisions?.some((item) => item.face === "potion")) return "消毒需要消耗 1 枚 Potion";
  return null;
}

export function readInfectedOakAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (
    !state.dungeon ||
    !state.dungeon.contentPacks?.includes("weald") ||
    !state.battle?.wealdMechanics ||
    !isDisinfectionQuest(state.dungeon) ||
    state.dungeon.roomCards?.active?.cardId !== INFECTION_OAK_ROOM_CARD_ID ||
    turn?.type !== "hero"
  )
    return null;
  return {
    command: { type: "disinfectInfectedOak" as const, actorId: turn.actorId },
    disabledReason: disinfectionProblem(state, turn.actorId),
  };
}

/** 1 行动 + 1 枚公共池 Potion，须站在 Poisonous Roots 星区且战斗未结束。 */
export function disinfectInfectedOak(state: GameState, actorId: string): ApplyResult {
  const problem = disinfectionProblem(state, actorId);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "当前不是英雄回合");
  const pool = b.provisions ?? [];
  const potionIndex = pool.findIndex((item) => item.face === "potion");
  const provisions = pool.filter((_, index) => index !== potionIndex);
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: "Infected Oak：花费 1 行动与 1 枚 Potion 消毒橡树",
    },
  ];
  const next: ApplyResult = {
    state: {
      ...state,
      dungeon: {
        ...state.dungeon!,
        disinfectionOakCount: (state.dungeon!.disinfectionOakCount ?? 0) + 1,
        disinfectedOakRoomIds: [
          ...(state.dungeon!.disinfectedOakRoomIds ?? []),
          state.dungeon!.position,
        ],
      },
      battle: {
        ...b,
        infectedOakDisinfected: true,
        provisions,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events,
  };
  return turn.actions === 1 ? finishTurn(next.state, actorId, next.events) : next;
}

/** 星区结束回合上腐蚀 2·2t。 */
export function endTurnPoisonousRoots(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId)!;
  if (actor.dead || actor.side !== "hero") return null;
  const area = battle.areas.find((a) => a.id === actor.areaId);
  if (!area?.poisonousRoots) return null;
  const stygian = wealdStygianEffect(state.dungeon, "poisonousRoots");
  const duration = stygian?.kind === "poisonousRoots" ? stygian.duration : 2;
  const amount = stygian?.kind === "poisonousRoots" ? stygian.blight : 2;
  const statuses = applyBattleSkillStatuses(
    battle,
    battle.entities,
    "",
    [
      {
        ...fixedDamageResolution(actor, "area:poisonousRoots"),
        targetStatusEffects: [{ kind: "blight", amount, duration }],
      },
    ],
    state.seed,
    battle.rngCursor,
  );
  if (statuses.status === "refused") return rejectBattleCommand(state, statuses.reason);
  const next: ApplyResult = {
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
        trigger: "poisonousRoots",
        message: `Poisonous Roots：英雄结束回合受到腐蚀 ${amount}·${duration}t`,
      },
    ],
  };
  if (next.events.some((e) => e.type === "commandRefused")) return next;
  const removed = removeCasualties(next, newlyDefeatedIds(battle, next.state.battle!.entities));
  return endAfterCasualties(removed) ?? removed;
}

export function disinfectionObjectiveBattleActive(state: GameState): boolean {
  return disinfectionBattleContext(state) === null;
}

export function isDisinfectionQuestId(
  questId: string | undefined,
): questId is typeof DISINFECTION_QUEST_ID {
  return questId === DISINFECTION_QUEST_ID;
}
