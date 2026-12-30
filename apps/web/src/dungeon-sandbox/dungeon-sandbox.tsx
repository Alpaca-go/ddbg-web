import type { GameState } from "@ddbg/engine";
import { lazy, Suspense } from "react";
import { AppErrorBoundary } from "../shared/error-boundary";
import { CampaignRecovery } from "./save/campaign-recovery";
import { useFormalTools } from "../tabletop/formal-frame";
import { TabletopFormalShell } from "../tabletop/tabletop-formal-shell";
import { playerEvent } from "./player-event";
import { saveQuest } from "./save/quest-save-runtime";
import { downloadQuestFile, gzipQuestText } from "./save/quest-save-storage";
import { CampaignSaveControls } from "./save/campaign-save-controls";
import { CampaignOverview } from "./campaign-overview";
import { useDungeonStore } from "./store";
import { DungeonHeader } from "./expedition/dungeon-header";
import { QuestMapPanel } from "./dungeon-map/quest-map-panel";
import { ScoutingPanel } from "./expedition/scouting-panel";
import { FormalDungeonExplorationView } from "./formal/formal-dungeon-exploration-view";
import { CampaignVictoryPanel, campaignRestartUrl } from "./quest-return/campaign-victory-panel";
import { CampaignDefeatPanel } from "./quest-return/campaign-defeat-panel";

const BattleView = lazy(() =>
  import("../battle/battle-view").then(({ BattleView }) => ({ default: BattleView })),
);

/** Formal non-battle dungeon phases share the tabletop center shell (exploration, return, hamlet, prep). */
function isFormalDungeonTabletopExploration(game: GameState, formal: boolean): boolean {
  if (!formal || game.battle) return false;
  return Boolean(game.dungeon);
}

export function DungeonSandbox({ formal = false }: { formal?: boolean } = {}) {
  const {
    game,
    events,
    eventLog,
    commands,
    questStart,
    quickBattle,
    dispatch,
    reset,
    select,
    page,
    fixture,
    preview,
  } = useDungeonStore();
  const tools = useFormalTools();
  const d = game.dungeon!;
  if (d.campaignVictory || d.campaignFailure) {
    const Panel = d.campaignVictory ? CampaignVictoryPanel : CampaignDefeatPanel;
    return (
      <Panel
        overview={questStart && <CampaignOverview />}
        game={game}
        recent={eventLog.slice(-5).map((e) => playerEvent(game, e))}
        archive={
          questStart
            ? {
                steps: commands.length,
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
      <div className="battle-messages">
        <div className="battle-notice" role="status">
          {game.battle.infectedOakDisinfected && (
            <span data-testid="infected-oak-completed">本场橡树已消毒 · </span>
          )}
          {formal && last?.battleLog
            ? [
                game.battle.roomName ?? "房间战斗",
                last.battleLog.round && "第 " + last.battleLog.round + " 轮",
              ]
                .filter(Boolean)
                .join(" · ")
            : last && playerEvent(game, last)}
          {questStart && last?.type === "commandRefused" && last.blockedDisplacement && (
            <span> 可在「存档文件」另存本战开局。</span>
          )}
        </div>
        <CampaignSaveControls />
      </div>
      <AppErrorBoundary fallback={<CampaignRecovery view="战斗" />}>
        <Suspense fallback={<p role="status">正在加载战斗版图…</p>}>
          <BattleView
            formal={formal}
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
      <CampaignSaveControls />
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
      {formal && <CampaignSaveControls />}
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
