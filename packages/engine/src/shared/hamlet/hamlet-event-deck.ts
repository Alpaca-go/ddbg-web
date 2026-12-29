import { MILITIA_TRAINING } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import rawEvents from "../../../../data/normalized/corebox/hamlet_event.json";
import { hamletEventFileSchema } from "../../../../data/src/core/hamlet/hamlet-event";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import { createRng } from "../core/rng";
import type { DungeonState } from "../dungeon/dungeon";

export const catalog = hamletEventFileSchema.parse(rawEvents).cards;

export function shuffleHamletEvents(ids: readonly string[], seed: number, cursor: number) {
  const rng = createRng(seed),
    deck = [...ids];
  for (let i = 0; i < cursor; i++) rng.next();
  let nextCursor = cursor;
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    nextCursor++;
  }
  return { deck, cursor: nextCursor };
}

/** 已抽出的事件与其他15张必须构成完整核心牌池。结算不得重抽或重复洗回。 */
export function hamletEventCompletionProblem(d: DungeonState) {
  const h = d.hamlet;
  return !h ||
    h.phase !== "eventBlocked" ||
    !h.active ||
    !Number.isSafeInteger(d.cursor + 15) ||
    h.deck.length + h.permanentlyRemoved.length !== 15 ||
    new Set([...h.deck, h.active, ...h.permanentlyRemoved]).size !== 16 ||
    [...h.deck, h.active, ...h.permanentlyRemoved].some(
      (id) => !catalog.some((card) => card.id === id),
    ) ||
    h.permanentlyRemoved.some((id) => !catalog.find((c) => c.id === id)?.permanentlyRemoved)
    ? "事件牌池不完整，不能洗回或开始准备"
    : null;
}
/** 事件全部英雄选择完成后，才洗回并启用印刷准备天数。 */
export function completeHamletEvent(
  state: GameState,
  militiaDays?: typeof MILITIA_TRAINING.trainedDays | typeof MILITIA_TRAINING.declinedDays,
): ApplyResult {
  const d = state.dungeon!,
    h = d.hamlet!;
  const card = catalog.find((candidate) => candidate.id === h.active)!;
  const days =
    card?.runtime === "militiaTraining" && card.id === MILITIA_TRAINING.id
      ? militiaDays === MILITIA_TRAINING.declinedDays
        ? (h.preparationDays ?? militiaDays)
        : militiaDays
      : (h.preparationDays ?? card?.days);
  if (
    hamletEventCompletionProblem(d) ||
    days == null ||
    (militiaDays !== undefined && card?.runtime !== "militiaTraining")
  )
    return rejectBattleCommand(state, "当前事件不能完成并洗回");
  const returned = card.permanentlyRemoved
    ? { deck: h.deck, cursor: d.cursor }
    : shuffleHamletEvents([...h.deck, h.active!], state.seed, d.cursor);
  const { eventRemainingHeroes, ...completed } = h;
  void eventRemainingHeroes;
  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor: returned.cursor,
        pending: null,
        hamlet: {
          ...completed,
          deck: returned.deck,
          permanentlyRemoved: card.permanentlyRemoved
            ? [...h.permanentlyRemoved, h.active!]
            : h.permanentlyRemoved,
          active: null,
          phase: days === 0 ? "preparationComplete" : "awaitingCaretaker",
          preparationDays: days,
          ...(days === 0 ? { remainingDays: 0 } : {}),
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `${card.name}：事件已结算并${card.permanentlyRemoved ? "永久移出牌堆" : "洗回"}；准备${days}天，${days === 0 ? "可选择下一任务" : "等待首日看守人"}`,
      },
    ],
  };
}
