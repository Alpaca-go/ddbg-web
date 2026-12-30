import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { nextBattleRoll } from "../../shared/battle/battle-roll";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { finishTurn } from "../../shared/dungeon/encounter-turn-end";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { resolveSeededHeroHealth } from "../../core/heroes/hero-health";
import { PROVISION_FACES, PROVISION_LABELS, type ProvisionFace } from "../../shared/trinkets/loot";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./quest-active";

/** p014：每艘沉船（地图目标房）至多 1 个 idol。 */
export function coveShipwreckIdolLimitMet(d: DungeonState, roomId: string): boolean {
  if (!coveQuestActive(d, "quest:cove:p014")) return false;
  return (d.coveShipwreckIdolsByRoom ?? {})[roomId] === true;
}

export function recordCoveShipwreckIdol(d: DungeonState, roomId: string): DungeonState {
  return {
    ...d,
    coveShipwreckIdolsByRoom: { ...(d.coveShipwreckIdolsByRoom ?? {}), [roomId]: true },
    coveShipwreckIdolCount: (d.coveShipwreckIdolCount ?? 0) + 1,
  };
}

export function coveShipwreckSearchingRollGrantsIdol(
  roll: number,
  roomId: string,
  d: DungeonState,
): boolean {
  if (!coveQuestActive(d, "quest:cove:p014")) return false;
  if (coveShipwreckIdolLimitMet(d, roomId)) return false;
  return roll >= 4 && roll <= 8;
}

const SHIPWRECK_ROOM_CARD = "room:cove:07";

function searchContext(state: GameState): string | null {
  const d = state.dungeon;
  if (!d || !covePackSelected(d.contentPacks) || !coveQuestActive(d, "quest:cove:p014"))
    return "非 The Shipwrecks 任务";
  if (d.rooms.find((r) => r.id === d.position)?.kind !== "objective") return "搜寻仅在目标房";
  if (d.roomCards?.active?.cardId !== SHIPWRECK_ROOM_CARD) return "当前板块不是 room:cove:07";
  return null;
}

function searchProblem(state: GameState, actorId: string): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  const context = searchContext(state);
  if (
    context ||
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 1 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    state.dungeon?.pending ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.areas.find((a) => a.id === hero.areaId)?.coveSearchArea
  )
    return context ?? "Old Storage：须在绿星区、至少 1 行动（房间 7 印刷）";
  return null;
}

export function readCoveShipwreckSearchAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (searchContext(state) || turn?.type !== "hero") return null;
  return {
    command: { type: "coveShipwreckSearch" as const, actorId: turn.actorId },
    disabledReason: searchProblem(state, turn.actorId),
  };
}

function applyTrapWounds(result: ApplyResult, actorId: string, wounds: number): ApplyResult {
  const { state } = result;
  const b = state.battle!;
  const entity = b.entities.find((e) => e.id === actorId && e.side === "hero");
  if (!entity?.life) return rejectBattleCommand(state, "陷阱结算需要有效英雄 Life");
  const effect = { type: "wounds" as const, amounts: [wounds] };
  const { rngCursor, ...resolved } = resolveSeededHeroHealth(
    { life: entity.life, wounds: entity.wounds, dead: entity.dead },
    effect,
    state.seed,
    b.rngCursor,
  );
  if (resolved.status !== "resolved")
    return rejectBattleCommand(
      state,
      resolved.status === "refused" ? resolved.reason : "Old Storage 死门骰未完成",
    );
  const entities = b.entities.map((e) =>
    e.id === actorId ? { ...e, wounds: resolved.state.wounds, dead: resolved.state.dead } : e,
  );
  const heroes = state.dungeon!.heroes.map((h) =>
    h.id === actorId ? { ...h, wounds: resolved.state.wounds, dead: resolved.state.dead } : h,
  );
  const wounded: ApplyResult = {
    state: {
      ...state,
      battle: { ...b, entities, rngCursor },
      dungeon: { ...state.dungeon!, heroes },
    },
    events: [
      ...result.events,
      {
        type: "heroHealthResolved",
        entityId: actorId,
        effect,
        resolution: resolved,
        message: `Old Storage 陷阱：${actorId} 承受 ${wounds} 伤口`,
      },
    ],
  };
  if (!resolved.deathblow) return finishSearchAfterOutcome(wounded, actorId);
  const removed = removeCasualties(wounded, [actorId]);
  if (removed.events.some((event) => event.type === "commandRefused")) return removed;
  return endAfterCasualties(removed) ?? finishTurn(removed.state, actorId, removed.events);
}

function appendProvision(state: GameState, face: ProvisionFace, id: string): ApplyResult {
  const b = state.battle!;
  const d = state.dungeon!;
  const token = { id, face };
  const exploration = d.explorationSetup
    ? { ...d.explorationSetup, provisions: [...d.explorationSetup.provisions, token] }
    : d.explorationSetup;
  return {
    state: {
      ...state,
      dungeon: exploration ? { ...d, explorationSetup: exploration } : d,
      battle: { ...b, provisions: [...(b.provisions ?? []), token] },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Old Storage：获得自选补给 ${PROVISION_LABELS[face]}（${id}）`,
      },
    ],
  };
}

function beginShipwreckProvisionChoice(
  state: GameState,
  actorId: string,
  roll: number,
): ApplyResult {
  const d = state.dungeon!;
  const b = state.battle!;
  const pending = {
    id: `cove-shipwreck-provision:${b.choiceCursor}`,
    actorId,
    prompt: `Old Storage 搜寻 d10=${roll}：选择一种补给（4–8，本船已有 idol）`,
    options: PROVISION_FACES.map((face) => ({
      id: face,
      label: PROVISION_LABELS[face],
    })),
  };
  return {
    state: {
      ...state,
      battle: { ...b, choiceCursor: b.choiceCursor + 1 },
      dungeon: {
        ...d,
        coveShipwreckProvisionActorId: actorId,
        pending,
      },
    },
    events: [{ type: "dungeonUpdated", message: pending.prompt }],
    pendingChoice: pending,
  };
}

export function chooseCoveShipwreckProvision(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon!;
  const pending = d.pending;
  if (
    !pending ||
    pending.id !== choiceId ||
    !pending.id.startsWith("cove-shipwreck-provision:") ||
    !(PROVISION_FACES as readonly string[]).includes(optionId)
  )
    return rejectBattleCommand(state, "Old Storage 补给选择无效");
  const actorId = d.coveShipwreckProvisionActorId;
  if (!actorId) return rejectBattleCommand(state, "缺少搜寻英雄");
  const { coveShipwreckProvisionActorId: _actorId, ...dungeon } = d;
  void _actorId;
  const granted = appendProvision(
    {
      ...state,
      dungeon: { ...dungeon, pending: null },
    },
    optionId as ProvisionFace,
    choiceId,
  );
  return finishSearchAfterOutcome(granted, actorId);
}

function finishSearchAfterOutcome(result: ApplyResult, actorId: string): ApplyResult {
  const b = result.state.battle;
  const turn = b?.encounter?.turn;
  if (!b || turn?.type !== "hero" || turn.actorId !== actorId) return result;
  const spent = {
    ...result,
    state: {
      ...result.state,
      battle: {
        ...b,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
  };
  return turn.actions === 1 ? finishTurn(spent.state, actorId, spent.events) : spent;
}

export function coveShipwreckSearch(state: GameState, actorId: string): ApplyResult {
  const problem = searchProblem(state, actorId);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const d = state.dungeon!;
  const roll = nextBattleRoll(state.seed, b.rngCursor);
  const searched = { ...b, rngCursor: b.rngCursor + 1 };
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Old Storage：花费 1 行动掷 d10=${roll}`,
    },
  ];
  const nextState: GameState = { ...state, battle: searched };

  if (roll >= 1 && roll <= 3) {
    const goldRoll = nextBattleRoll(state.seed, searched.rngCursor);
    const gold = 2 * goldRoll;
    const loot = b.loot ? { ...b.loot, gold: b.loot.gold + gold } : b.loot;
    const rewardState = {
      ...nextState,
      dungeon: { ...d, gold: d.gold + gold },
      battle: { ...searched, rngCursor: searched.rngCursor + 1, loot },
    };
    events.push({
      type: "dungeonUpdated",
      message: `Old Storage：x2 金币 d10=${goldRoll} → +${gold} 金币`,
    });
    return finishSearchAfterOutcome({ state: rewardState, events }, actorId);
  }

  if (roll >= 9 && roll <= 10) {
    const level = d.explorationSetup?.dungeonLevel ?? 1;
    return applyTrapWounds({ state: nextState, events }, actorId, 3 * level);
  }

  if (coveShipwreckSearchingRollGrantsIdol(roll, d.position, d)) {
    const dungeon = recordCoveShipwreckIdol(d, d.position);
    events.push({
      type: "dungeonUpdated",
      message: `Shipwrecks：d10=${roll} 获得 idol（本沉船首张）`,
    });
    return finishSearchAfterOutcome({ state: { ...nextState, dungeon }, events }, actorId);
  }

  events.push({
    type: "dungeonUpdated",
    message: `Old Storage：d10=${roll} 自选补给（本船 idol 已出或未命中）`,
  });
  const choice = beginShipwreckProvisionChoice(nextState, actorId, roll);
  return {
    ...choice,
    events: [...events, ...choice.events],
  };
}
