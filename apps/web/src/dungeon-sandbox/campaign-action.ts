import { throwsFor, type Throw } from "../dice/throws";
import { startBattleCommand } from "../battle/battle-command-options";
import type { Follow } from "./view-props";
import {
  hamletActionOptions,
  applyCommand,
  campaignEvents,
  QUEST_EVENT_LOG_LIMIT,
  readRevealedInitiative,
  updateCampaignJournal,
  type CampaignJournal,
  type Command,
  type GameEvent,
  type GameState,
} from "@ddbg/engine";
import { nextQuickStep } from "../battle/quick-turn";
import { campaignCommand } from "./campaign-command";

export type Progress = {
  game: GameState;
  events: readonly GameEvent[];
  eventLog: readonly GameEvent[];
  commands: readonly Command[];
  journal: CampaignJournal;
  revealedInitiative: ReturnType<typeof readRevealedInitiative>;
};

const steps: Partial<Record<Command["type"], string>> = {
  resolveChoice: "回合开始",
  drawInitiative: "抽先攻",
  prepareMonsterAction: "选招",
  moveMonsterToRange: "定位",
  playMonsterSkill: "结算",
};

/** 仅在玩家主动核对收益且没有需要处理的分支时续接。读档仍停在原命令。 */
function readyForExchange(game: GameState) {
  const d = game.dungeon;
  return (
    d?.phase === "exited" &&
    d.questSummary &&
    !d.questSummary.awarded &&
    !d.hamletReturn &&
    !d.pending &&
    !d.deathTrinketChoice &&
    !d.replacementPreparation &&
    !game.inventoryOverflowHold &&
    !game.trinketChoice &&
    !game.battle &&
    !d.heroes.some((h) => h.dead || h.resolveCardId)
  );
}

/** 每步先落日志再向引擎询问下一步，快速战斗至多续接同一角色的四个步骤。 */
export function campaignAction(initial: Progress, input: Command, quick: boolean, follow?: Follow) {
  const dice: Throw[] = [];
  let progress = initial;
  let command: Command | undefined = input;
  const followed: string[] = [];
  for (
    let index = 0;
    command &&
    index < (typeof follow === "object" && "camp" in follow ? Math.max(1, follow.camp.length) : 5);
    index++
  ) {
    const { game, journal, commands, eventLog, revealedInitiative } = progress;
    try {
      const recorded: Command = campaignCommand(game, command);
      const result = applyCommand(game, recorded);
      const events = campaignEvents(game, result);
      const refused = result.events.some((event) => event.type === "commandRefused");
      progress = {
        game: result.state,
        journal: updateCampaignJournal(
          journal,
          game,
          result.state,
          recorded,
          result.events,
          commands.length + 1,
        ),
        events,
        eventLog: [...eventLog, ...events].slice(-QUEST_EVENT_LOG_LIMIT),
        revealedInitiative: result.state.battle?.encounter
          ? readRevealedInitiative(revealedInitiative, result.events)
          : [],
        commands: refused ? commands : [...commands, recorded],
      };
      if (refused) break;
      dice.push(...throwsFor(recorded, result.events, result.state, !!game.battle));
      const next = result.state.dungeon;
      const choice = next?.pending;
      if (follow === "passDay" && recorded.type === "passHamletDay") {
        if (
          result.pendingChoice ||
          next?.hamlet?.phase !== "heroActions" ||
          next.hamlet.day !== initial.game.dungeon?.hamlet?.day ||
          next.pending ||
          result.state.trinketChoice
        )
          break;
        command = hamletActionOptions(result.state).find(
          (o) => o.command.type === "passHamletDay",
        )?.command;
        continue;
      }
      if (
        follow === "returnIfReady" &&
        recorded.type === "resolveChoice" &&
        recorded.choiceId.startsWith("dungeon-exit:") &&
        recorded.optionId === "agree" &&
        next?.phase === "exited" &&
        !next.pending &&
        !result.pendingChoice &&
        !next.questSummary
      ) {
        command = { type: "summarizeDungeonQuest" };
        continue;
      }
      if (typeof follow === "object" && "recruit" in follow) {
        const draft = next?.replacementPreparation,
          id = follow.recruit[index + 1];
        if (
          !id ||
          !draft ||
          draft.stage !== "skills" ||
          draft.hero?.id !== follow.heroId ||
          recorded.type !== "resolveChoice" ||
          recorded.optionId !== follow.recruit[index] ||
          recorded.choiceId !== game.dungeon?.replacementPreparation?.choice.id ||
          next?.deathTrinketChoice ||
          result.state.trinketChoice ||
          !draft.choice.options.some((o) => o.id === id)
        )
          break;
        command = { type: "resolveChoice", choiceId: draft.choice.id, optionId: id };
        continue;
      }
      if (typeof follow === "object" && "nextChoice" in follow) {
        if (
          index !== 0 ||
          !choice ||
          choice.id !== follow.nextChoice ||
          result.state.trinketChoice ||
          !choice.options.some((o) => o.id === follow.optionId)
        )
          break;
        command = { type: "resolveChoice", choiceId: choice.id, optionId: follow.optionId };
        continue;
      }
      if (typeof follow === "object") {
        const optionId = follow.camp[index + 1];
        if (
          !optionId ||
          !choice?.id.startsWith("dungeon-rest:") ||
          !choice.options.some((o) => o.id === optionId) ||
          result.state.trinketChoice ||
          next?.rest?.used
        )
          break;
        command = { type: "resolveChoice", choiceId: choice.id, optionId };
        continue;
      }
      if (
        follow === "enterBattle" &&
        recorded.type === "startDungeonBattle" &&
        result.state.battle &&
        !result.state.battle.encounter &&
        !result.pendingChoice &&
        !result.state.trinketChoice &&
        !next?.pending
      ) {
        command = startBattleCommand;
        continue;
      }
      if (follow === "onlyRoute") {
        if (
          recorded.type === "beginDungeonExploration" &&
          choice?.id.startsWith("dungeon-route:") &&
          choice.options.length === 1
        ) {
          command = { type: "resolveChoice", choiceId: choice.id, optionId: choice.options[0]!.id };
          continue;
        }
        break;
      }
      if (follow === "blanks") {
        const roll = next?.exploration?.rolls?.find(
          (r) => !r.resolved && r.face === "blank" && choice?.options.some((o) => o.id === r.id),
        );
        const original = initial.game.dungeon?.exploration?.rolls?.find(
          (r) => input.type === "resolveChoice" && r.id === input.optionId,
        );
        if (
          choice?.id.startsWith("dungeon-die:") &&
          roll &&
          roll.heroId === original?.heroId &&
          !result.state.trinketChoice
        ) {
          command = { type: "resolveChoice", choiceId: choice.id, optionId: roll.id };
          continue;
        }
        break;
      }
      if (
        follow === "returnIfReady" &&
        recorded.type === "summarizeDungeonQuest" &&
        !result.pendingChoice &&
        readyForExchange(result.state)
      ) {
        command = { type: "beginReturnToHamlet" };
        continue;
      }
      if (!quick || recorded.type === "beginReturnToHamlet") break;
      if (index > 0) followed.push(steps[recorded.type]!);
      command = nextQuickStep(
        game,
        recorded,
        result,
        follow === "fastMonster",
        follow === "fastDraw",
        follow === "autoDraw" && !followed.includes("抽先攻") && index < 4,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "命令执行发生未预期错误";
      const refused: GameEvent = { type: "commandRefused", message };
      progress = {
        ...progress,
        events: [refused],
        eventLog: [...progress.eventLog, refused].slice(-QUEST_EVENT_LOG_LIMIT),
      };
      break;
    }
  }
  return { ...progress, dice, quickSummary: followed.join(" › ") };
}
