import { familyTrinketsQuest } from "../../../../data/src/warrens/quests/p003-family-trinkets";
import { familyTrinketsQuestSummarySchema } from "../../../../data/src/shared/quest-summary";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { discardHeldTrinket } from "../../shared/trinkets/trinket-acquisition";

export function familyTrinketsLair(dungeon: DungeonState | undefined): boolean {
  return (
    dungeon?.questDistribution?.questId === familyTrinketsQuest.id &&
    dungeon.rooms.some((room) => room.id === dungeon.position && room.kind === "lair")
  );
}

export const FAMILY_TRINKETS_RETURN_CHOICE = "dungeon-family-trinkets-return:";

function options(dungeon: DungeonState) {
  const found = Object.values(dungeon.familyTrinketsByLair ?? {});
  return (dungeon.trinkets?.held ?? []).flatMap(({ cardId }) => {
    const card = dungeon.trinkets?.cards.find((card) => card.id === cardId);
    return found.includes(cardId) && card?.level === familyTrinketsQuest.trinketLevel
      ? [{ id: cardId, label: `交还 ${card.name}` }]
      : [];
  });
}

export function offerFamilyTrinketsReturn(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const returned = d.familyTrinketsReturned ?? [];
  const eligible = options(d);
  if (eligible.length && returned.length < familyTrinketsQuest.maxReturnedTrinkets) {
    const pending = {
      id: `${FAMILY_TRINKETS_RETURN_CHOICE}${d.decision}`,
      prompt: "每交还一件本次地牢取得的 II 级饰品获得 1 XP，最多 3 件。",
      options: [...eligible, { id: "done", label: "结束交还" }],
    };
    return {
      state: { ...state, dungeon: { ...d, decision: d.decision + 1, pending } },
      events: [],
      pendingChoice: pending,
    };
  }
  return summarizeFamilyTrinkets(state);
}

function summarizeFamilyTrinkets(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const { familyTrinketsReturned: returned = [], ...dungeon } = d;
  const summary = familyTrinketsQuestSummarySchema.parse({
    questId: familyTrinketsQuest.id,
    name: familyTrinketsQuest.name,
    clearedRoomIds: d.rooms
      .filter((room) => room.cleared)
      .map((room) => room.id)
      .sort(),
    returnedTrinketIds: returned,
    xpPerHero: returned.length,
    stagecoachXp: returned.length,
    awarded: false,
  });
  return {
    state: { ...state, dungeon: { ...dungeon, pending: null, questSummary: summary } },
    events: [
      { type: "dungeonUpdated", message: `Family Trinkets：交还 ${returned.length} 件饰品` },
    ],
  };
}

export function resolveFamilyTrinketsReturn(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  if (
    state.battle ||
    d?.phase !== "exited" ||
    d.questSummary ||
    d.questDistribution?.questId !== familyTrinketsQuest.id ||
    d.pending?.id !== choiceId ||
    !choiceId.startsWith(FAMILY_TRINKETS_RETURN_CHOICE) ||
    !d.pending.options.some((option) => option.id === optionId)
  )
    return refuse("Family Trinkets 交还选择已失效");
  if (optionId === "done") return summarizeFamilyTrinkets(state);
  const returned = d.familyTrinketsReturned ?? [];
  if (
    !d.trinkets ||
    returned.length >= familyTrinketsQuest.maxReturnedTrinkets ||
    !options(d).some((option) => option.id === optionId)
  )
    return refuse("只能交还仍持有的本次地牢 II 级饰品");
  const removed = discardHeldTrinket(d.trinkets, optionId);
  if (removed.status === "refused") return refuse(removed.reason);
  return offerFamilyTrinketsReturn({
    ...state,
    dungeon: { ...d, trinkets: removed.pool, familyTrinketsReturned: [...returned, optionId] },
  });
}
