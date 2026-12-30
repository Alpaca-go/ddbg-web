import { embarkGearIssues } from "../hamlet/embark-gear";
import { slotInfo } from "./save-summary";
import { useDungeonStore } from "../store";
import { QuestSaveControls } from "./quest-save-controls";
import { restoreQuest, saveQuest } from "./quest-save-runtime";

export function CampaignSaveControls() {
  const {
    game,
    commands,
    questStart,
    saveMark,
    backupStep,
    draftStep,
    backupWarning,
    fileMenuOpen,
  } = useDungeonStore();
  const last = commands.at(-1)?.type;
  const copy =
    game.battle?.encounter &&
    game.dungeon?.finalFormSequence?.status !== "awaitingDeployment" &&
    last !== "finishDungeonBattle" &&
    last !== "startBattle" &&
    last !== "deployFinalBattleForm"
      ? "battle"
      : (last === "offerNextQuest" || last === "enterDarkestDungeon") &&
          game.dungeon?.pending?.id.startsWith("hamlet-next-quest:") &&
          embarkGearIssues(game).length
        ? "beforeQuest"
        : null;
  function assertCurrent() {
    const current = useDungeonStore.getState();
    if (
      current.game !== game ||
      current.questStart !== questStart ||
      current.commands !== commands
    ) {
      throw new Error("保存期间进度已变化，请重新保存。");
    }
  }
  return (
    <QuestSaveControls
      active={
        questStart && {
          fileMenuOpen,
          toggleFiles: () => useDungeonStore.setState({ fileMenuOpen: !fileMenuOpen }),
          game,
          commands,
          questStart,
          saveMark,
          backupStep,
          draftStep,
          backupWarning,
          info: () => slotInfo(game, questStart, commands.length),
          assertCurrent,
          saved: (target) => {
            assertCurrent();
            useDungeonStore.setState({
              saveMark: { target, action: "save", step: commands.length },
            });
          },
          save: () => saveQuest(questStart, commands, game),
          recovery: copy && {
            label: copy === "battle" ? "另存本战开局" : "另存抽牌前进度",
            create: () => saveQuest(questStart, commands, game, copy),
          },
        }
      }
      restore={(json, source, options) =>
        restoreQuest(json, source, { expectedGame: game, ...options })
      }
    />
  );
}
