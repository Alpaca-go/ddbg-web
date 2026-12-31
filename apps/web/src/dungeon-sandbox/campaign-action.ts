import {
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

type Progress = {
  game: GameState;
  events: readonly GameEvent[];
  eventLog: readonly GameEvent[];
  commands: readonly Command[];
  journal: CampaignJournal;
  revealedInitiative: ReturnType<typeof readRevealedInitiative>;
};

const steps: Partial<Record<Command["type"], string>> = {
  resolveChoice: "回合开始",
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
export function campaignAction(
  initial: Progress,
  input: Command,
  quick: boolean,
  follow?: "returnIfReady",
) {
  let progress = initial;
  let command: Command | undefined = input;
  const followed: string[] = [];
  for (let index = 0; command && index <= 4; index++) {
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
      command = nextQuickStep(game, recorded, result);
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
  return { ...progress, quickSummary: followed.join(" › ") };
}
