import { useDungeonStore } from "../store";
import { QuestSaveControls } from "./quest-save-controls";
import { restoreQuest, saveQuest } from "./quest-save-runtime";

export function CampaignSaveControls() {
  const { game, commands, questStart } = useDungeonStore();
  return (
    <QuestSaveControls
      active={
        questStart && {
          game,
          commands,
          questStart,
          save: () => saveQuest(questStart, commands, game),
        }
      }
      restore={(json, confirmed) => restoreQuest(json, game, confirmed)}
    />
  );
}
