import { QuestThumb } from "./quest-thumb";
import { CampaignSaveControls } from "../dungeon-sandbox/save/campaign-save-controls";
import { CampaignOverview } from "../dungeon-sandbox/campaign-overview";
import { playerEvent } from "../dungeon-sandbox/player-event";
import { loadCampaignHistory } from "../dungeon-sandbox/save/quest-save-runtime";
import { FormalFrame, FormalCenter, type FormalTools } from "./formal-frame";
import { readBasicQuest } from "../../../../packages/data/src/shared/quests/basic-quests";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  encounterForcesRetreatAfterRound,
  QUEST_EVENT_LOG_LIMIT,
  readFinalFormSequence,
  type GameState,
} from "@ddbg/engine";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import { useDungeonStore, useDungeonDisplay } from "../dungeon-sandbox/store";
import { boardGame } from "../dungeon-sandbox/round-plan";
import { TurnReview } from "./sections/turn-review";
import { BattleRecord, useBattleFeedback } from "./sections/battle-record";
import { TableMotion } from "./sections/table-motion";
import { TableMoments } from "./sections/table-moments";
import { adaptQuestMetaFromGame } from "./phase/adapt-quest-meta-from-game";
import {
  adaptGameStateToTabletopWorld,
  resolveEffectiveFlowPhase,
  resolveFlowStepText,
} from "./phase/engine-bridge";
import { planForPhase } from "./phase/phase-zone-plan";
import type { FlowPhaseId } from "./phase/flow-phase";
import { TabletopDetailPanel } from "./sections/tabletop-detail-panel";
import { HeroStanceTrack } from "./sections/hero-stance-track";
import { FormalBattleInitiative, initiativeOutlook } from "./sections/formal-battle-initiative";
import { usePlayers } from "../shared/table-players";
import { handoff, responsibleHero } from "../dungeon-sandbox/handoff";
import { TabletopPartyColumn } from "./sections/tabletop-party-column";
import { TabletopTopBar } from "./sections/tabletop-top-bar";
import { createFormalDisplayState, formalDetailIsValid } from "./phase/formal-display-state";
import type { TabletopDetailTargetKind } from "./tabletop-detail-types";
import type { TabletopHeroState, TabletopQuestMeta, TabletopState } from "./tabletop-types";
import { mergeTabletopDisplayState } from "./use-tabletop-display-state";
import { useTabletopEntityName } from "./use-tabletop-entity-name";
import { TabletopFormalUiProvider } from "./tabletop-formal-ui-context";
import { battleStep } from "../battle/battle-step";

type FormalUiAction =
  | {
      readonly type: "selectDetail";
      readonly kind: TabletopDetailTargetKind;
      readonly targetId: string;
    }
  | { readonly type: "selectHero"; readonly heroId: string }
  | { readonly type: "closeDetail" };

function formalUiReducer(state: TabletopState, action: FormalUiAction): TabletopState {
  switch (action.type) {
    case "selectDetail":
      return {
        ...state,
        ui: {
          ...state.ui,
          detailTargetKind: action.kind,
          detailTargetId: action.targetId,
          ...(action.kind === "hero" ? { activeHeroId: action.targetId } : {}),
        },
      };
    case "selectHero":
      return {
        ...state,
        ui: {
          ...state.ui,
          activeHeroId: action.heroId,
          detailTargetKind: "hero",
          detailTargetId: action.heroId,
        },
      };
    case "closeDetail":
      return { ...state, ui: { ...state.ui, detailTargetId: null } };
    default:
      return state;
  }
}

function heroDisplayNameFromCatalog(hero: {
  readonly id: string;
  readonly hero?: string | null;
  readonly heroStatId?: string;
}): string {
  if (hero.hero) return hero.hero;
  const stat = questBattleData.heroStats.find((s) => s.id === hero.heroStatId);
  return stat?.name ?? "—";
}

export function TabletopFormalShell({
  tools,
  preEmbarkPhase = null,
  setupHeroes,
  setupQuest,
  children,
}: {
  readonly tools: FormalTools;
  readonly preEmbarkPhase?: FlowPhaseId | null;
  readonly setupHeroes?: readonly TabletopHeroState[];
  readonly setupQuest?: Partial<TabletopQuestMeta>;
  readonly children: ReactNode;
}) {
  const storeGame = useDungeonDisplay(boardGame);
  const committed = useDungeonDisplay((s) => s.game);
  const turnPlan = useDungeonDisplay((s) => s.plan);
  const planError = useDungeonDisplay((s) => s.planError);
  const roundOrder = useDungeonDisplay((s) => !!s.questStart && s.roundOrder);
  const setRoundOrder = useDungeonDisplay((s) => s.setRoundOrder);
  const undoAction = useDungeonDisplay((s) => (s.plan ? s.undoAction : undefined));
  const review = !!turnPlan?.ready;
  const send = useDungeonDisplay((s) => s.dispatch);
  const quickBattle = useDungeonDisplay((s) => s.quickBattle);
  const autoDraw = useDungeonDisplay((s) => s.autoDraw);
  const safeStart = useDungeonDisplay((s) => s.safeStart);
  const quickSummary = useDungeonDisplay((s) => s.quickSummary);
  const table = usePlayers((s) => s.table);
  const journal = useDungeonDisplay((s) => s.journal);
  const [battleActionHost, setBattleActionHost] = useState<HTMLDivElement | null>(null);
  const beforeEmbark = Boolean(preEmbarkPhase);
  const engineGame: GameState | null = beforeEmbark ? null : storeGame;
  const currentPlayer = engineGame
    ? handoff(engineGame, journal, table, review ? turnPlan?.actorId : undefined)
    : undefined;

  const [uiBase, dispatchUi] = useReducer(formalUiReducer, undefined, () =>
    createFormalDisplayState(),
  );

  const worldPatch = useMemo(() => {
    if (beforeEmbark && setupHeroes?.length) {
      return { heroes: [...setupHeroes] };
    }
    if (engineGame) {
      return adaptGameStateToTabletopWorld(engineGame, {
        heroDisplayName: heroDisplayNameFromCatalog,
      });
    }
    return null;
  }, [engineGame, beforeEmbark, setupHeroes]);

  const state = useMemo(() => {
    const bridge = {
      game: engineGame,
      ...(preEmbarkPhase ? { preEmbarkPhase } : {}),
    };
    let merged: TabletopState = {
      ...uiBase,
      ui: {
        ...uiBase.ui,
        engineBridge: bridge,
        demoPhaseOverride: null,
      },
    };
    if (worldPatch) {
      if (engineGame) {
        merged = mergeTabletopDisplayState(merged, engineGame, worldPatch);
      } else if (worldPatch.heroes) {
        merged = { ...merged, heroes: worldPatch.heroes };
      }
      merged = {
        ...merged,
        ui: { ...merged.ui, engineBridge: bridge, demoPhaseOverride: null },
      };
    }
    if (setupQuest) {
      merged = { ...merged, quest: { ...merged.quest, ...setupQuest } };
    }
    if (engineGame) {
      const questPatch = adaptQuestMetaFromGame(engineGame);
      if (questPatch) {
        merged = { ...merged, quest: { ...merged.quest, ...questPatch } };
      }
      const gold = engineGame.battle?.loot?.gold ?? engineGame.dungeon?.gold;
      if (gold !== undefined) {
        merged = { ...merged, battle: { ...merged.battle, gold } };
      }
      const light = engineGame.battle?.light;
      if (light !== undefined) {
        merged = { ...merged, battle: { ...merged.battle, light } };
      }
    }
    return merged;
  }, [uiBase, engineGame, preEmbarkPhase, worldPatch, setupQuest]);

  const flowPhase = useMemo(
    () => resolveEffectiveFlowPhase(state.ui.engineBridge, null, state.ui.phase),
    [state.ui.engineBridge, state.ui.phase],
  );
  const flowStepText = useMemo(
    () => resolveFlowStepText(state.ui.engineBridge, null, flowPhase),
    [state.ui.engineBridge, flowPhase],
  );
  const entityName = useTabletopEntityName(state.heroes, state.monsters);
  const plan = planForPhase(flowPhase);

  const detailTrigger = useRef<HTMLElement | null>(null);
  const rememberTrigger = useCallback(() => {
    detailTrigger.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);
  const partyClick = useRef<((id: string) => boolean) | null>(null);
  const [partyHints, setPartyHints] = useState<ReadonlyMap<string, string>>(() => new Map());
  const showPartyHints = useCallback((next: ReadonlyMap<string, string>) => {
    setPartyHints((before) =>
      before.size === next.size && [...next].every(([id, label]) => before.get(id) === label)
        ? before
        : next,
    );
  }, []);
  const selectHero = useCallback(
    (heroId: string) => {
      if (partyClick.current?.(heroId)) return;
      rememberTrigger();
      dispatchUi({ type: "selectHero", heroId });
    },
    [rememberTrigger],
  );
  const selectBattleEntity = useCallback(
    (side: "hero" | "monster", entityId: string) => {
      rememberTrigger();
      dispatchUi({ type: "selectDetail", kind: side, targetId: entityId });
    },
    [rememberTrigger],
  );
  const selectQuest = useCallback(
    (questCardId: string) => {
      rememberTrigger();
      dispatchUi({ type: "selectDetail", kind: "quest", targetId: questCardId });
    },
    [rememberTrigger],
  );
  const selectRoomCard = useCallback(
    (roomCardId: string) => {
      rememberTrigger();
      dispatchUi({ type: "selectDetail", kind: "room", targetId: roomCardId });
    },
    [rememberTrigger],
  );
  const selectRoomNode = useCallback(
    (roomNodeId: string) => {
      const active = engineGame?.dungeon?.roomCards?.active;
      const position = engineGame?.dungeon?.position;
      if (active?.cardId && position === roomNodeId) {
        rememberTrigger();
        dispatchUi({ type: "selectDetail", kind: "room", targetId: active.cardId });
      }
    },
    [engineGame, rememberTrigger],
  );
  const closeDetail = useCallback(() => {
    dispatchUi({ type: "closeDetail" });
    const focused = document.activeElement;
    if (focused === detailTrigger.current || focused?.closest('[data-testid="tabletop-detail"]')) {
      if (detailTrigger.current?.isConnected) detailTrigger.current.focus();
    }
  }, []);
  const detailValid = formalDetailIsValid(state, flowPhase);
  const detailOpen = state.ui.detailTargetId !== null && detailValid;
  useEffect(() => {
    if (!detailValid) dispatchUi({ type: "closeDetail" });
  }, [detailValid]);
  useEffect(() => {
    if (!detailOpen || tools.rulesOpen || tools.logOpen) return;
    // 小屏详情覆盖部分棋盘。Tab 移回被遮挡的位置时先露出控件，保留正常的跨栏导航。
    const revealFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.closest(".tt-formal-center")) return;
      const box = target.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (top?.closest(".tt-detail")) dispatchUi({ type: "closeDetail" });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector('dialog:modal,[data-testid="card-inspect-modal"]')
      ) {
        event.preventDefault();
        closeDetail();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", revealFocus);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", revealFocus);
    };
  }, [detailOpen, closeDetail, tools.rulesOpen, tools.logOpen]);
  const revealedInitiative = useDungeonDisplay((s) => s.revealedInitiative);
  const storeEvents = useDungeonDisplay((s) => (s.eventLog.length ? s.eventLog : s.events));
  const motionOff = useDungeonDisplay((s) => s.diceSpeed === "off");
  const canReplay = useDungeonDisplay((s) => !!s.questStart);
  const feedback = useBattleFeedback(flowPhase === "battle" ? engineGame : null);
  const session = useDungeonDisplay((s) => s.session);
  const rolling = useDungeonStore((s) => !!s.beforeRoll);

  const decisionActor = review
    ? turnPlan?.actorId
    : (engineGame && responsibleHero(engineGame)) || undefined;
  const formalUiApi = useMemo(
    () => ({
      feedback,
      eventLog: storeEvents,
      motionOff,
      partyClick,
      roundOrder,
      turnReview: review,
      undoAction,
      showPartyHints,
      seats: journal.seats ?? engineGame?.dungeon?.heroes.map((h) => h.id) ?? [],
      autoDraw,
      safeStart,
      decisionActor,
      owners: currentPlayer?.owners,
      currentOwner: currentPlayer?.owner,
      quests: journal.quests,
      lastBattle: journal.last,
      selectBattleEntity,
      selectRoomCard,
      selectRoomNode,
      selectQuest,
      battleActionHost,
      conditions: journal.conditions,
    }),
    [
      feedback,
      storeEvents,
      motionOff,
      roundOrder,
      review,
      undoAction,
      decisionActor,
      engineGame,
      showPartyHints,
      journal.seats,
      autoDraw,
      safeStart,
      currentPlayer?.owners,
      currentPlayer?.owner,
      journal.quests,
      journal.last,
      selectBattleEntity,
      selectRoomCard,
      selectRoomNode,
      selectQuest,
      battleActionHost,
      journal.conditions,
    ],
  );

  const formalResources = useMemo(() => {
    const base = {
      gold: engineGame?.battle?.loot?.gold ?? engineGame?.dungeon?.gold,
      light: engineGame?.battle?.light ?? engineGame?.dungeon?.explorationSetup?.light,
      round: engineGame?.battle?.encounter?.round,
      stagecoachXp: engineGame?.dungeon?.stagecoachXp,
    };
    if (flowPhase !== "dungeonExploration" || !engineGame?.dungeon) return base;
    const d = engineGame.dungeon;
    const provisionCount = d.explorationSetup?.provisions.length;
    return {
      ...base,
      ...(provisionCount !== undefined ? { provisionCount } : {}),
    };
  }, [engineGame, flowPhase]);

  const lastEvent = storeEvents.at(-1);
  const turn = engineGame?.battle?.encounter?.turn;
  const ending =
    turn?.type === "finished"
      ? { label: turn.outcome === "victory" ? "战斗胜利" : "撤退", hint: "核对战果后继续战役。" }
      : turn?.type === "halted"
        ? turn.reason === "heroesDefeated"
          ? { label: "英雄全灭", hint: "先处置遗物，再结算英雄全灭。" }
          : { label: "双方全灭", hint: "本场停止。" }
        : undefined;
  const step =
    engineGame?.battle &&
    (engineGame.dungeon?.deathTrinketChoice
      ? { label: "分配遗物", hint: "由存活英雄接收，或确认弃置" }
      : engineGame.dungeon?.replacementPreparation
        ? { label: "准备替补", hint: "战斗暂停，补员决定完成后继续" }
        : lastEvent?.type === "commandRefused" && lastEvent.blockedDisplacement
          ? { label: "挤出受阻", hint: "可保留进度并重试本战" }
          : (ending ?? battleStep(engineGame.battle)));
  const dungeon = engineGame?.dungeon;
  const intermission =
    engineGame && dungeon?.finalFormSequence?.status === "awaitingDeployment"
      ? readFinalFormSequence(engineGame)
      : undefined;
  const battleGame =
    flowPhase === "battle" && engineGame?.battle && !intermission ? engineGame : undefined;
  const fourRoundLimit = !!battleGame && encounterForcesRetreatAfterRound(battleGame, 4);
  const outlook = battleGame && initiativeOutlook(battleGame, entityName, fourRoundLimit);
  const reviewingEnd = review && (turn?.type === "finished" || turn?.type === "halted");
  const reviewingRound =
    review && battleGame?.battle?.encounter?.round !== committed.battle?.encounter?.round;
  const region =
    dungeon?.bossExpeditionRegion ??
    (dungeon && readBasicQuest(dungeon.questDistribution)?.expeditionRegion);
  const scene =
    flowPhase === "questSetup"
      ? "road"
      : flowPhase === "expeditionPrep"
        ? "expedition"
        : flowPhase === "hamlet"
          ? "hamlet"
          : flowPhase === "questReturn"
            ? "return"
            : dungeon?.darkest || region === "darkestDungeon"
              ? "darkest"
              : (region ?? "ruins");
  return (
    <TabletopFormalUiProvider value={formalUiApi}>
      <FormalFrame
        tools={tools}
        scene={scene}
        flowPhase={flowPhase}
        engineGame={engineGame}
        events={engineGame ? storeEvents : []}
        logLimit={QUEST_EVENT_LOG_LIMIT}
        journal={journal}
        loadHistory={canReplay ? loadCampaignHistory : undefined}
        describeEvent={(event) => (engineGame ? playerEvent(engineGame, event) : event.message)}
        detailOpen={detailOpen}
      >
        {engineGame && <TableMotion game={engineGame} />}
        {engineGame && <TableMoments game={engineGame} />}
        <TabletopTopBar
          saves={engineGame && !beforeEmbark && <CampaignSaveControls />}
          handoff={currentPlayer?.text}
          overview={engineGame && !beforeEmbark && <CampaignOverview />}
          formalResources={formalResources}
          phase={flowPhase}
          stepText={
            turnPlan
              ? (review ? "回合待确认" : "预演中，可撤销") +
                " · 结束回合后才生效，存档只记录已提交的行动。"
              : intermission && engineGame?.battle
                ? "形态交接 · 部署下一形态后重新抽取先攻"
                : step
                  ? `${step.label} · ${step.hint}`
                  : flowStepText
          }
          quest={state.quest}
          battle={state.battle}
          {...tools}
          questThumb={QuestThumb}
          onSelectQuest={() => selectQuest(state.quest.questCardId)}
          questDetailSelected={
            detailOpen &&
            state.ui.detailTargetKind === "quest" &&
            state.ui.detailTargetId === state.quest.questCardId
          }
        />

        {flowPhase !== "questSetup" && (
          <TabletopPartyColumn
            day={engineGame?.dungeon?.hamlet}
            members={engineGame?.dungeon?.heroes}
            hints={partyHints}
            nextHeroId={
              !review && turn?.type === "awaitingInitiative" ? outlook?.hero?.actor.id : undefined
            }
            handoff={currentPlayer}
            phase={flowPhase}
            phaseCaption={plan.party}
            heroes={state.heroes}
            activeHeroId={
              detailOpen
                ? state.ui.activeHeroId
                : flowPhase === "battle"
                  ? (currentPlayer?.actor ?? state.heroes.find((h) => h.isCurrentActor)?.id ?? "")
                  : (decisionActor ?? "")
            }
            compact
            dataSource={beforeEmbark ? "setup" : "engine"}
            onSelectHero={selectHero}
          />
        )}

        {flowPhase === "battle" && engineGame?.battle && (
          <div className="battle-left-middle">
            <HeroStanceTrack battle={engineGame.battle} onSelectHero={selectHero} />
            {feedback && <BattleRecord key={session} feedback={feedback} />}
          </div>
        )}

        <FormalCenter flowPhase={flowPhase}>{children}</FormalCenter>
        <TabletopDetailPanel
          key={detailOpen ? state.ui.detailTargetKind : "closed"}
          collapsible
          onClose={closeDetail}
          onCommand={
            engineGame
              ? (command) => {
                  if (review || boardGame(useDungeonStore.getState()) !== engineGame) return;
                  send(command);
                  if (command.type === "useCoreTrinket") closeDetail();
                }
              : undefined
          }
          detailCaption={plan.detail}
          kind={state.ui.detailTargetKind}
          targetId={detailOpen ? state.ui.detailTargetId : null}
          quest={state.quest}
          heroes={state.heroes}
          monsters={state.monsters}
          entityName={entityName}
          engineGame={engineGame}
        />

        {flowPhase === "battle" && engineGame?.battle && (
          <FormalBattleInitiative
            orderMode={{
              enabled: roundOrder,
              change: setRoundOrder,
              locked: !!turnPlan || !canReplay,
            }}
            reviewNote={
              reviewingEnd ? "战果待确认" : reviewingRound ? "确认后进入下一轮" : undefined
            }
            quick={{
              enabled: quickBattle,
              settings: !roundOrder && (
                <div className="initiative-speed">
                  <label title="仅在手动完成行动后续抽一张。可用补给、主动饰品或死门会暂停续抽。">
                    <input
                      type="checkbox"
                      aria-label="无资源与风险时自动抽先攻"
                      checked={autoDraw}
                      onChange={(e) => useDungeonStore.setState({ autoDraw: e.target.checked })}
                    />
                    安全时续抽先攻
                  </label>
                  <label title="手动抽先攻时，全队满血、零压力、无流血腐蚀且光照已满时，跳过起手补给；仍可随时关闭。">
                    <input
                      type="checkbox"
                      checked={safeStart}
                      onChange={(e) => useDungeonStore.setState({ safeStart: e.target.checked })}
                    />
                    全员无损时跳过补给
                  </label>
                </div>
              ),
              summary: quickSummary,
              change: (enabled) =>
                useDungeonStore.setState({ quickBattle: enabled, quickSummary: "" }),
            }}
            {...(intermission && {
              intermission: {
                completed: intermission.progress.completedForms.length,
                total: intermission.forms.length,
              },
            })}
            fourRoundLimit={fourRoundLimit}
            outlook={outlook}
            encounter={review ? committed.battle?.encounter : engineGame.battle.encounter}
            revealed={revealedInitiative}
            entityName={entityName}
          />
        )}
        {flowPhase === "battle" && (
          <section
            className="tt-dock tt-dock--formal-battle"
            aria-label="战斗操作"
            aria-busy={rolling}
            data-testid="tabletop-action-dock"
          >
            {review && <TurnReview />}
            {planError && (
              <div className="turn-plan-error" role="alert">
                {planError}
              </div>
            )}
            <div ref={setBattleActionHost} className="tt-battle-action-host" hidden={review} />
          </section>
        )}
      </FormalFrame>
    </TabletopFormalUiProvider>
  );
}
