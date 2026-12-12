import { deepInTheWarrensQuest } from "../../../../data/src/warrens/quests/p011-deep-in-the-warrens";
import { formalWarrensLevelThreeQuestIds } from "../../../../data/src/shared/quests/basic-quests";
import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { PROVISION_LABELS } from "../../shared/trinkets/loot";

export const DEEP_IN_WARRENS_DISCARD_CHOICE = "dungeon-deep-in-the-warrens:";

function questActive(d: DungeonState): boolean {
  return (
    d.campaignLevel === 3 &&
    d.contentPacks?.includes("warrens") === true &&
    d.questDistribution?.questId === deepInTheWarrensQuest.id &&
    formalWarrensLevelThreeQuestIds(d.warrensLevelThreeQuests).includes(deepInTheWarrensQuest.id)
  );
}

/** 在已完成的房间离场之后、下一房间效果或回村前，弃掉一颗公共补给骰。 */
export function offerDeepInTheWarrensDiscard(before: GameState, result: ApplyResult): ApplyResult {
  const from = before.dungeon;
  const to = result.state.dungeon;
  const provisions = to?.explorationSetup?.provisions;
  if (
    !from ||
    !to ||
    to.pending ||
    !provisions?.length ||
    !questActive(from) ||
    !questActive(to) ||
    !from.layout.nodes.some((node) => node.id === from.position && node.kind === "room") ||
    result.events.some((event) => event.type === "commandRefused")
  )
    return result;

  const leftDungeon = to.phase === "exited" && from.pending?.id.startsWith("dungeon-exit:");
  if (!leftDungeon && from.position === to.position) return result;

  const pending = {
    id: `${DEEP_IN_WARRENS_DISCARD_CHOICE}${to.decision}`,
    actorId: "party",
    prompt: "Deep in the Warrens：离开房间，选择弃掉一颗公共补给骰",
    options: provisions.map(({ id, face }) => ({
      id,
      label: `弃掉 ${PROVISION_LABELS[face]}（${id}）`,
    })),
  };
  return {
    state: { ...result.state, dungeon: { ...to, pending, decision: to.decision + 1 } },
    events: result.events,
    pendingChoice: pending,
  };
}

export function chooseDeepInTheWarrensDiscard(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon;
  const setup = d?.explorationSetup;
  const provision = setup?.provisions.find(({ id }) => id === optionId);
  if (
    !d ||
    !questActive(d) ||
    !setup ||
    !provision ||
    !d.pending?.id.startsWith(DEEP_IN_WARRENS_DISCARD_CHOICE) ||
    d.pending.id !== choiceId ||
    !d.pending.options.some(({ id }) => id === optionId)
  )
    return rejectBattleCommand(state, "离房弃补给选择不存在、已过期或补给无效");

  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        pending: null,
        explorationSetup: {
          ...setup,
          provisions: setup.provisions.filter(({ id }) => id !== optionId),
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: `Deep in the Warrens：弃掉 ${PROVISION_LABELS[provision.face]}（${optionId}）`,
      },
    ],
  };
}
