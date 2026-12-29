import type { GameState } from "@ddbg/engine";
import { lazy, Suspense } from "react";
import { useFormalTools } from "../tabletop/formal-frame";
import { TabletopFormalShell } from "../tabletop/tabletop-formal-shell";
import { CampaignSaveControls } from "./save/campaign-save-controls";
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
  const { game, events, commands, dispatch, reset, select, page, fixture, preview } =
    useDungeonStore();
  const tools = useFormalTools();
  const d = game.dungeon!;
  /** R9 战役胜利是终局：替换战斗/探索台面，避免停在无命令可用的战场。 */
  if (d.campaignVictory)
    return (
      <CampaignVictoryPanel
        game={game}
        onNewCampaign={() => window.location.assign(campaignRestartUrl(window.location.href))}
      />
    );
  /** R9 战役失败也是终局：与胜利面板对称，给「开新战役」。 */
  if (d.campaignFailure)
    return (
      <CampaignDefeatPanel
        game={game}
        onNewCampaign={() => window.location.assign(campaignRestartUrl(window.location.href))}
      />
    );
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
  const body = game.battle ? (
    <>
      <CampaignSaveControls />
      <Suspense fallback={<p role="status">正在加载战斗版图…</p>}>
        <BattleView
          formal={formal}
          game={game}
          dispatch={dispatch}
          events={events}
          commands={commands}
          layout="dungeon"
          notice={events.at(-1)?.message ?? ""}
        />
      </Suspense>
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
