import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { gainNegativeQuirk } from "../../shared/core/conditions";
import { finishTurn } from "../../shared/dungeon/encounter";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  drawTrinketAtLevel,
  setTrinketDeck,
  trinketDeck,
  trinketPoolProblem,
  type TrinketPool,
} from "../../shared/trinkets/trinket-acquisition";
import { createRng } from "../../shared/core/rng";
import { covePackSelected } from "../mechanics";
import { coveQuestActive } from "./cove-quest-active";

const TAINTED_LEVEL = 3 as const;

export function heldTaintedTrinkets(pool: TrinketPool): readonly { heroId: string; cardId: string }[] {
  return pool.held.filter((h) => h.tainted).map((h) => ({ heroId: h.heroId, cardId: h.cardId }));
}

export function assignCoveTaintedTrinketsOnEmbark(
  d: DungeonState,
  seed: number,
  cursor: number,
): DungeonState {
  if (!covePackSelected(d.contentPacks) || !coveQuestFieldActive(d)) return d;
  const heroes = d.heroes.filter((h) => !h.dead);
  let pool = d.trinkets!;
  let nextCursor = cursor;
  let held = [...pool.held];
  for (const hero of heroes) {
    if (held.some((h) => h.heroId === hero.id && h.tainted)) continue;
    const slotsUsed = held.filter((h) => h.heroId === hero.id).length;
    if (slotsUsed >= (hero.level ?? 1)) continue;
    const drawn = drawTrinketAtLevel(pool, heroes, hero.id, TAINTED_LEVEL, seed, nextCursor);
    if (drawn.status === "refused") continue;
    pool = drawn.pool;
    nextCursor = drawn.cursor;
    const cardId = pool.incoming!.cardId;
    held = [...held, { cardId, heroId: hero.id, face: "upright" as const, tainted: true as const }];
    pool = { ...pool, incoming: null, held };
  }
  return { ...d, trinkets: pool, cursor: nextCursor };
}

function coveQuestFieldActive(
  d: Pick<DungeonState, "contentPacks" | "questDistribution">,
): boolean {
  return coveQuestActive(d, "quest:cove:p015");
}

function cleanseContext(state: GameState): string | null {
  const d = state.dungeon;
  if (!d || !covePackSelected(d.contentPacks) || !coveQuestActive(d, "quest:cove:p015"))
    return "非 Tainted Trinkets 任务";
  if (d.rooms.find((r) => r.id === d.position)?.kind !== "objective") return "净化饰品须在目标房";
  if (d.coveCleansedTrinketRoomIds?.includes(d.position)) return "本目标房已净化过饰品";
  return null;
}

function heroTaintedCard(pool: TrinketPool, heroId: string): string | null {
  return pool.held.find((h) => h.heroId === heroId && h.tainted)?.cardId ?? null;
}

function cleanseProblem(state: GameState, actorId: string): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  const context = cleanseContext(state);
  if (
    context ||
    !b ||
    !state.dungeon?.trinkets ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 1 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation ||
    !b.areas.find((a) => a.id === hero.areaId)?.coveRedStar
  )
    return context ?? "净化须站在红星区、至少 1 行动且持有污染饰品";
  if (!heroTaintedCard(state.dungeon.trinkets, actorId))
    return "该英雄没有污染饰品可净化";
  return null;
}

export function readCoveCleanseTaintedTrinketAction(state: GameState) {
  const turn = state.battle?.encounter?.turn;
  if (cleanseContext(state) || turn?.type !== "hero") return null;
  return {
    command: { type: "cleanseCoveTaintedTrinket" as const, actorId: turn.actorId },
    disabledReason: cleanseProblem(state, turn.actorId),
  };
}

export function cleanseCoveTaintedTrinket(state: GameState, actorId: string): ApplyResult {
  const problem = cleanseProblem(state, actorId);
  if (problem) return rejectBattleCommand(state, problem);
  const b = state.battle!;
  const d = state.dungeon!;
  const turn = b.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "当前不是英雄回合");
  const cardId = heroTaintedCard(d.trinkets!, actorId)!;
  const held = d.trinkets!.held.map((h) =>
    h.heroId === actorId && h.cardId === cardId ? { ...h, tainted: undefined } : h,
  );
  const cleansed = (d.coveCleansedTrinketCount ?? 0) + 1;
  const events: GameEvent[] = [
    {
      type: "roomInteractionResolved",
      actorId,
      message: `Tainted Trinkets：花费 1 行动净化 ${cardId}；累计 ${cleansed} 件`,
    },
  ];
  const next: ApplyResult = {
    state: {
      ...state,
      dungeon: {
        ...d,
        trinkets: { ...d.trinkets!, held },
        coveCleansedTrinketCount: cleansed,
        coveCleansedTrinketRoomIds: [...(d.coveCleansedTrinketRoomIds ?? []), d.position],
      },
      battle: {
        ...b,
        trinkets: { ...b.trinkets!, held },
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 1 } },
      },
    },
    events,
  };
  return turn.actions === 1 ? finishTurn(next.state, actorId, next.events) : next;
}

export function resolveEmbarkTaintedTrinketGaps(
  state: GameState,
): ApplyResult | null {
  const d = state.dungeon;
  if (!d?.trinkets || !coveQuestFieldActive(d) || d.phase !== "awaitingProvisions" || d.pending)
    return null;
  const heroes = d.heroes.filter((h) => !h.dead);
  const missing = heroes.filter(
    (h) => !d.trinkets!.held.some((t) => t.heroId === h.id && t.tainted),
  );
  if (!missing.length) return null;
  const hero = missing[0]!;
  const options = d.trinkets.held
    .filter((t) => t.heroId === hero.id)
    .map((t) => ({
      id: `taint-held:${t.cardId}`,
      label: `将已装备 ${t.cardId} 标为污染`,
    }));
  if (!options.length) return null;
  const pending = {
    id: `cove-tainted-pick:${d.decision}:${hero.id}`,
    prompt: `${hero.id}：选择一件饰品视为污染（p015）`,
    options,
  };
  return {
    state: { ...state, dungeon: { ...d, pending, decision: d.decision + 1 } },
    events: [],
    pendingChoice: pending,
  };
}

export function chooseEmbarkTaintedTrinket(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon!;
  if (!d.pending || d.pending.id !== choiceId || !optionId.startsWith("taint-held:"))
    return rejectBattleCommand(state, "污染饰品选择无效");
  const cardId = optionId.slice("taint-held:".length);
  const held = d.trinkets!.held.map((h) =>
    h.cardId === cardId ? { ...h, tainted: true as const } : h,
  );
  const next = {
    ...state,
    dungeon: { ...d, trinkets: { ...d.trinkets!, held }, pending: null },
  };
  const again = resolveEmbarkTaintedTrinketGaps(next);
  if (again?.pendingChoice)
    return {
      ...again,
      events: [
        {
          type: "dungeonUpdated",
          message: `已将 ${cardId} 标为污染`,
        },
        ...again.events,
      ],
    };
  return {
    state: next.state,
    events: [{ type: "dungeonUpdated", message: `已将 ${cardId} 标为污染` }],
  };
}

export function beginCoveTaintedTrinketHamletReturn(state: GameState): ApplyResult | null {
  const d = state.dungeon;
  if (!d?.trinkets || !d.hamletReturn || d.hamletReturn.phase !== "converting" || d.pending)
    return null;
  if (d.questSummary?.questId !== "quest:cove:p015") return null;
  const tainted = heldTaintedTrinkets(d.trinkets);
  if (!tainted.length) return null;
  const resolved = new Set(d.hamletReturn.taintedTrinketResolvedHeroIds ?? []);
  const nextHero = tainted.find((t) => !resolved.has(t.heroId));
  if (!nextHero) return null;
  const pending = {
    id: `cove-tainted-return:${d.decision}:${nextHero.heroId}`,
    prompt: `${nextHero.heroId} 仍持有污染饰品：净化留下（2 负面怪癖）或移除并洗回牌堆`,
    options: [
      { id: "purify-keep", label: "获得 2 张负面怪癖并净化留下" },
      { id: "remove-shuffle", label: "移除并洗回 3 级牌堆" },
    ],
  };
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        hamletReturn: { ...d.hamletReturn, phase: "taintedTrinkets" },
        pending,
        decision: d.decision + 1,
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `${nextHero.heroId}：选择污染饰品回村处置（非强制）`,
      },
    ],
    pendingChoice: pending,
  };
}

function shuffleCardBack(pool: TrinketPool, cardId: string, seed: number, cursor: number): {
  pool: TrinketPool;
  cursor: number;
} {
  const partition = trinketDeck(pool, TAINTED_LEVEL);
  if (!partition) return { pool, cursor };
  const deck = [...(partition.deck ?? [])];
  const rng = createRng(seed);
  for (let i = 0; i < cursor; i++) rng.next();
  deck.push(cardId);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return {
    pool: setTrinketDeck(pool, TAINTED_LEVEL, deck),
    cursor: cursor + deck.length,
  };
}

export function chooseCoveTaintedTrinketHamletReturn(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon!;
  if (!d.pending || d.pending.id !== choiceId || !d.hamletReturn)
    return rejectBattleCommand(state, "污染饰品回村选择无效");
  const heroId = choiceId.split(":").pop()!;
  const heldEntry = d.trinkets!.held.find((h) => h.heroId === heroId && h.tainted);
  if (!heldEntry) return rejectBattleCommand(state, "该英雄已无污染饰品");
  let pool = d.trinkets!;
  let cursor = d.cursor;
  const events: GameEvent[] = [];
  let heroes = d.heroes;
  let conditions = d.conditions;
  if (optionId === "purify-keep") {
    for (let i = 0; i < 2; i++) {
      const gained = gainNegativeQuirk(conditions!, heroes, heroId, state.seed, cursor);
      if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
      heroes = gained.heroes;
      conditions = gained.pool;
      cursor = gained.cursor;
      events.push({
        type: "dungeonUpdated",
        message: `${heroId}：为保留污染饰品获得负面怪癖 ${gained.quirkId}`,
      });
      if (gained.replaceOptions) {
        const pending = {
          id: `hamlet-quirk:${d.decision}`,
          actorId: heroId,
          prompt: "第四负面怪癖：选择替换正面怪癖（永久死亡规则第 26 页）",
          options: gained.replaceOptions.map((cardId) => ({
            id: cardId,
            label: conditions!.quirks.find((q) => q.id === cardId)!.name,
          })),
        };
        return {
          state: {
            ...state,
            dungeon: { ...d, heroes, conditions, cursor, pending, decision: d.decision + 1 },
          },
          events,
          pendingChoice: pending,
        };
      }
    }
    pool = {
      ...pool,
      held: pool.held.map((h) =>
        h.heroId === heroId && h.tainted ? { ...h, tainted: undefined } : h,
      ),
    };
    events.push({ type: "dungeonUpdated", message: `${heroId}：净化并保留饰品` });
  } else if (optionId === "remove-shuffle") {
    pool = {
      ...pool,
      held: pool.held.filter((h) => !(h.heroId === heroId && h.cardId === heldEntry.cardId)),
    };
    const shuffled = shuffleCardBack(pool, heldEntry.cardId, state.seed, cursor);
    pool = shuffled.pool;
    cursor = shuffled.cursor;
    events.push({ type: "dungeonUpdated", message: `${heroId}：移除污染饰品并洗回牌堆` });
  } else {
    return rejectBattleCommand(state, "无效选项");
  }
  if (trinketPoolProblem(pool, heroes))
    return rejectBattleCommand(state, trinketPoolProblem(pool, heroes)!);
  const resolvedIds = [...(d.hamletReturn.taintedTrinketResolvedHeroIds ?? []), heroId];
  const nextDungeon: DungeonState = {
    ...d,
    heroes,
    conditions,
    cursor,
    trinkets: pool,
    pending: null,
    hamletReturn: {
      ...d.hamletReturn,
      taintedTrinketResolvedHeroIds: resolvedIds,
    },
  };
  const nextState = { ...state, dungeon: nextDungeon };
  const more = beginCoveTaintedTrinketHamletReturn(nextState);
  if (more?.pendingChoice) return { ...more, events: [...events, ...more.events] };
  return {
    state: {
      ...nextState,
      dungeon: {
        ...nextDungeon,
        hamletReturn: { ...nextDungeon.hamletReturn!, phase: "converting" },
      },
    },
    events: [...events, { type: "dungeonUpdated", message: "污染饰品回村处置完成，继续意志转换" }],
  };
}