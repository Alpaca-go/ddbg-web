import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { createRng } from "../../shared/core/rng";
import { finishTurn } from "../../shared/dungeon/encounter";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import {
  PROVISION_FACES,
  PROVISION_LABELS,
  type ProvisionFace,
} from "../../shared/trinkets/loot";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

/** p014：每艘沉船（地图目标房）至多 1 个 idol。 */
export function coveShipwreckIdolLimitMet(
  d: DungeonState,
  roomId: string,
): boolean {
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

export function coveShipwreckSearchingRollGrantsIdol(roll: number, roomId: string, d: DungeonState): boolean {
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
  if (d.roomCards?.active?.cardId !== SHIPWRECK_ROOM_CARD)
    return "当前板块不是 room:cove:07";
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

function applyTrapWounds(
  state: GameState,
  actorId: string,
  wounds: number,
): { state: GameState; events: GameEvent[] } | { refuse: string } {
  const b = state.battle!;
  const entity = b.entities.find((e) => e.id === actorId && e.side === "hero");
  if (!entity?.life) return { refuse: "陷阱结算需要有效英雄 Life" };
  const resolved = resolveHeroHealth(
    { life: entity.life, wounds: entity.wounds, dead: entity.dead },
    { type: "wounds", amounts: [wounds] },
  );
  if (resolved.status === "needsRoll")
    return { refuse: "Old Storage 陷阱在未接线死门停点触发（R29）" };
  if (resolved.status === "refused") return { refuse: resolved.reason };
  const entities = b.entities.map((e) =>
    e.id === actorId
      ? { ...e, wounds: resolved.state.wounds, dead: resolved.state.dead }
      : e,
  );
  const heroes = state.dungeon!.heroes.map((h) =>
    h.id === actorId
      ? { ...h, wounds: resolved.state.wounds, dead: resolved.state.dead }
      : h,
  );
  return {
    state: {
      ...state,
      battle: { ...b, entities },
      dungeon: { ...state.dungeon!, heroes },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Old Storage 陷阱：${actorId} 承受 ${wounds} 伤口`,
      },
    ],
  };
}

function appendProvision(
  state: GameState,
  face: ProvisionFace,
  actorId: string,
): ApplyResult {
  const b = state.battle!;
  const d = state.dungeon!;
  const id = `cove-shipwreck-provision:${d.decision}:${actorId}:${b.provisions?.length ?? 0}`;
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

function beginShipwreckProvisionChoice(state: GameState, actorId: string, roll: number): ApplyResult {
  const d = state.dungeon!;
  const pending = {
    id: `cove-shipwreck-provision:${d.decision}`,
    prompt: `Old Storage 搜寻 d10=${roll}：选择一种补给（4–8，本船已有 idol）`,
    options: PROVISION_FACES.map((face) => ({
      id: face,
      label: PROVISION_LABELS[face],
    })),
  };
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        coveShipwreckProvisionActorId: actorId,
        pending,
        decision: d.decision + 1,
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
  const granted = appendProvision(
    {
      ...state,
      dungeon: {
        ...d,
        pending: null,
        coveShipwreckProvisionActorId: undefined,
      },
    },
    optionId as ProvisionFace,
    actorId,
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
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "当前不是英雄回合");
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const roll = Math.floor(rng.next() * 10) + 1;
  let cursor = d.cursor + 1;
  let dungeon: DungeonState = { ...d, cursor };
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Old Storage：花费 1 行动掷 d10=${roll}`,
    },
  ];
  let nextState: GameState = { ...state, dungeon, battle: b };

  if (roll >= 1 && roll <= 3) {
    const goldRoll = Math.floor(rng.next() * 10) + 1;
    cursor += 1;
    const gold = 2 * goldRoll;
    dungeon = { ...dungeon, cursor, gold: dungeon.gold + gold };
    const loot = b.loot ? { ...b.loot, gold: b.loot.gold + gold } : b.loot;
    nextState = {
      ...nextState,
      dungeon,
      battle: loot ? { ...b, loot } : b,
    };
    events.push({
      type: "dungeonUpdated",
      message: `Old Storage：x2 金币 d10=${goldRoll} → +${gold} 金币`,
    });
    return finishSearchAfterOutcome({ state: nextState, events }, actorId);
  }

  if (roll >= 9 && roll <= 10) {
    cursor += 1;
    dungeon = { ...dungeon, cursor };
    const level = dungeon.explorationSetup?.dungeonLevel ?? 1;
    const trap = applyTrapWounds({ ...nextState, dungeon }, actorId, 3 * level);
    if ("refuse" in trap) return rejectBattleCommand(state, trap.refuse);
    return finishSearchAfterOutcome(
      { state: trap.state, events: [...events, ...trap.events] },
      actorId,
    );
  }

  if (coveShipwreckSearchingRollGrantsIdol(roll, d.position, dungeon)) {
    dungeon = recordCoveShipwreckIdol(dungeon, d.position);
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
  const choice = beginShipwreckProvisionChoice({ ...nextState, dungeon }, actorId, roll);
  return {
    ...choice,
    events: [...events, ...choice.events],
  };
}