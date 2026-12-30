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

/** 一次点击至多续接同一角色的四个步骤。每步先落日志再向引擎询问下一步。 */
export function campaignAction(initial: Progress, input: Command, quick: boolean) {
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
      if (refused || !quick) break;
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
