import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { createRng } from "../../shared/core/rng";
import { finishTurn } from "../../shared/dungeon/encounter";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

/** p014：每间目标房至多 1 个 idol（整趟最多 3）。 */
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
  const d = state.dungeon!;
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
    return context ?? "搜寻须站在绿星区、至少 1 行动（核心规则书第 18 页）";
  if (d.coveShipwreckSearchedRoomIds?.includes(d.position))
    return "本目标房已搜寻过";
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
  const grantsIdol = coveShipwreckSearchingRollGrantsIdol(roll, d.position, d);
  let dungeon = {
    ...d,
    cursor: d.cursor + 1,
    coveShipwreckSearchedRoomIds: [...(d.coveShipwreckSearchedRoomIds ?? []), d.position],
  };
  const events: GameEvent[] = [];
  if (grantsIdol) {
    dungeon = recordCoveShipwreckIdol(dungeon, d.position);
    events.push({
      type: "dungeonUpdated",
      message: `Shipwrecks：搜寻 d10=${roll}，获得 idol（代替自选补给）；本房 idol 已上限`,
    });
  } else {
    events.push({
      type: "dungeonUpdated",
      message: `Shipwrecks：搜寻 d10=${roll}；${roll <= 3 || roll >= 9 ? "无事" : "本房已出 idol，4–8 仍按自选补给"}`,
    });
  }
  const next: ApplyResult = {
    state: {
      ...state,
      dungeon,
      battle: {
        ...b,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events: [
      {
        type: "roomInteractionResolved",
        actorId,
        message: `搜寻：花费 1 行动掷 d10=${roll}（核心规则书第 18 页）`,
      },
      ...events,
    ],
  };
  return turn.actions === 1 ? finishTurn(next.state, actorId, next.events) : next;
}