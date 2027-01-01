import { QUEST_EVENT_LOG_LIMIT, type GameState } from "@ddbg/engine";
import { lazy, Suspense } from "react";
import { AppErrorBoundary } from "../shared/error-boundary";
import { CampaignRecovery } from "./save/campaign-recovery";
import { useFormalTools } from "../tabletop/formal-frame";
import { CampaignLog } from "../tabletop/sections/campaign-log";
import { TabletopFormalShell } from "../tabletop/tabletop-formal-shell";
import { playerEvent } from "./player-event";
import { loadCampaignHistory, saveQuest } from "./save/quest-save-runtime";
import { downloadQuestFile, gzipQuestText } from "./save/quest-save-storage";
import { CampaignSaveControls } from "./save/campaign-save-controls";
import { CampaignOverview } from "./campaign-overview";
import { useDungeonDisplay } from "./store";
import { boardGame, turnPreview } from "./round-plan";
import { DungeonHeader } from "./expedition/dungeon-header";
import { QuestMapPanel } from "./dungeon-map/quest-map-panel";
import { ScoutingPanel } from "./expedition/scouting-panel";
import { FormalDungeonExplorationView } from "./formal/formal-dungeon-exploration-view";
import { CampaignVictoryPanel, campaignRestartUrl } from "./quest-return/campaign-victory-panel";
import { CampaignDefeatPanel } from "./quest-return/campaign-defeat-panel";
import { endingHighlight } from "./quest-return/ending-highlight";

const BattleView = lazy(() =>
  import("../battle/battle-view").then(({ BattleView }) => ({ default: BattleView })),
);

/** Formal non-battle dungeon phases share the tabletop center shell (exploration, return, hamlet, prep). */
function isFormalDungeonTabletopExploration(game: GameState, formal: boolean): boolean {
  if (!formal || game.battle) return false;
  return Boolean(game.dungeon);
}

export function DungeonSandbox({ formal = false }: { formal?: boolean } = {}) {
  const store = useDungeonDisplay((s) => s);
  const game = boardGame(store);
  const { events, commands } = turnPreview(store);
  const {
    journal,
    endingNotice,
    backupStep,
    draftStep,
    eventLog,
    questStart,
    quickBattle,
    dispatch,
    reset,
    select,
    page,
    fixture,
    preview,
  } = store;
  const tools = useFormalTools();
  const d = game.dungeon!;
  if (d.campaignVictory || d.campaignFailure) {
    const Panel = d.campaignVictory ? CampaignVictoryPanel : CampaignDefeatPanel;
    return (
      <>
        <Panel
          journal={journal}
          overview={
            questStart && (
              <>
                <CampaignOverview />
                <button type="button" aria-expanded={tools.logOpen} onClick={tools.onToggleLog}>
                  战役日志
                </button>
              </>
            )
          }
          game={game}
          highlight={endingHighlight(game, eventLog)}
          recent={eventLog
            .filter((e) => e.type !== "commandRefused")
            .slice(-5)
            .map((e) => playerEvent(game, e))}
          archive={
            questStart
              ? {
                  steps: commands.length,
                  endingNotice,
                  recoveryStep: Math.max(backupStep ?? -1, draftStep ?? -1),
                  download: async (compressed) => {
                    const save = await saveQuest(questStart, commands, game);
                    downloadQuestFile(
                      save,
                      compressed ? await gzipQuestText(JSON.stringify(save)) : undefined,
                    );
                  },
                }
              : undefined
          }
          onNewCampaign={() => window.location.assign(campaignRestartUrl(window.location.href))}
        />
        {questStart && tools.logOpen && (
          <CampaignLog
            journal={journal}
            events={eventLog}
            describe={(event) => playerEvent(game, event)}
            limit={QUEST_EVENT_LOG_LIMIT}
            load={loadCampaignHistory}
            onClose={tools.onToggleLog}
          />
        )}
      </>
    );
  }
  const pendingChoice = d.deathTrinketChoice ?? d.replacementPreparation?.choice ?? d.pending;
  const hamletPhase = Boolean(d.hamlet);
  const questReturnPhase = Boolean(d.hamletReturn || d.phase === "exited");
  const showDungeonMap = !hamletPhase && !(formal && questReturnPhase);
  const formalTabletopExploration = isFormalDungeonTabletopExploration(game, formal);
  if (!formal && game.battle) {
    return (
      <>
        <div className="shell">
          <CampaignSaveControls />
        </div>
        <BattleView
          game={game}
          dispatch={dispatch}
          events={events}
          commands={commands}
          layout="dungeon"
          notice={events.map((e) => e.message).join("；")}
        />
      </>
    );
  }
  const last = events.at(-1);
  const body = game.battle ? (
    <>
      <AppErrorBoundary fallback={<CampaignRecovery view="战斗" />}>
        <Suspense fallback={<p role="status">正在加载战斗版图…</p>}>
          <BattleView
            formal={formal}
            notice={
              <div className="battle-messages">
                <div className="battle-notice" role="status">
                  {game.battle.infectedOakDisinfected && (
                    <span data-testid="infected-oak-completed">本场橡树已消毒 · </span>
                  )}
                  {last &&
                    (!last.battleLog ||
                      [
                        "turnStarted",
                        "turnEnded",
                        "statusTurnStarted",
                        "passiveTriggered",
                        "casualtyRemoved",
                        "commandRefused",
                      ].includes(last.type)) && (
                      <span data-error={last.type === "commandRefused"}>
                        {last.type !== "commandRefused" && "上一步 · "}
                        {playerEvent(game, last)}
                      </span>
                    )}
                  {questStart && last?.type === "commandRefused" && last.blockedDisplacement && (
                    <span> 可在「存档管理」另存本战开局。</span>
                  )}
                </div>
              </div>
            }
            quickBattle={quickBattle && !!questStart}
            game={game}
            dispatch={dispatch}
            events={events}
            commands={commands}
            layout="dungeon"
          />
        </Suspense>
      </AppErrorBoundary>
    </>
  ) : formalTabletopExploration && !preview ? (
    <main className="shell shell--formal-exploration">
      <FormalDungeonExplorationView
        game={game}
        dispatch={dispatch}
        events={events}
        commands={commands}
        formal
        reset={reset}
        pendingChoice={pendingChoice}
      />
    </main>
  ) : (
    <main className="shell">
      {showDungeonMap && (
        <DungeonHeader
          game={game}
          formal={formal}
          page={page}
          fixture={fixture}
          preview={preview}
        />
      )}
      {showDungeonMap && (
        <QuestMapPanel
          game={game}
          formal={formal}
          page={page}
          fixture={fixture}
          preview={preview}
          select={select}
        />
      )}
      {!preview && (
        <ScoutingPanel
          game={game}
          dispatch={dispatch}
          events={events}
          commands={commands}
          formal={formal}
          reset={reset}
          pendingChoice={pendingChoice}
        />
      )}
    </main>
  );
  return formal ? <TabletopFormalShell tools={tools}>{body}</TabletopFormalShell> : body;
}
