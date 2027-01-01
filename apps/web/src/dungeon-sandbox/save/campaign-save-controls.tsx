import { embarkGearIssues } from "../hamlet/embark-gear";
import { slotInfo } from "./save-summary";
import { useDungeonStore } from "../store";
import { QuestSaveControls } from "./quest-save-controls";
import { restoreQuest, saveQuest } from "./quest-save-runtime";
import { preserveBeforeRetry, refreshSaveMarks, sessionKey } from "./automatic-save";

export function CampaignSaveControls({ onSaving }: { onSaving?: (busy: boolean) => void }) {
  const {
    session,
    game,
    journal,
    commands,
    questStart,
    saveMark,
    backupStep,
    draftStep,
    backupWarning,
    events,
    fileMenuOpen,
    plan,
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
          previewing: !!plan,
          fileMenuOpen,
          toggleFiles: () => useDungeonStore.setState({ fileMenuOpen: !fileMenuOpen }),
          game,
          commands,
          questStart,
          saveMark,
          backupStep,
          draftStep,
          draftKey: sessionKey(questStart),
          onDraftRemoved: refreshSaveMarks,
          onSaving,
          backupWarning,
          info: () => slotInfo(game, questStart, commands.length, undefined, journal.seats),
          assertCurrent,
          assertSession: () => {
            if (useDungeonStore.getState().session !== session)
              throw new Error("战役已切换，取消写入原进度。");
          },
          saved: (target, origin) => {
            if (target === "quick") {
              if (useDungeonStore.getState().session !== session) return;
            } else assertCurrent();
            useDungeonStore.setState({
              saveMark: { target, action: "save", step: commands.length, origin },
            });
          },
          save: () => saveQuest(questStart, commands, game),
          retry:
            copy === "battle" &&
            events.some((e) => e.type === "commandRefused" && e.blockedDisplacement)
              ? async () => {
                  if (
                    !window.confirm(
                      "将当前进度保留在「存档管理 → 存档位 → 自动备份」的重试前草稿，再从本战第一次抽先攻前继续。确定重试吗？",
                    )
                  )
                    return;
                  const opening = await saveQuest(questStart, commands, game, "battle");
                  assertCurrent();
                  await restoreQuest(JSON.stringify(opening), "battle", {
                    expectedGame: game,
                    beforeRestore: preserveBeforeRetry,
                  });
                }
              : null,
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
