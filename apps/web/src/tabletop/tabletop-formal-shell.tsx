import { TablePlayersButton } from "../shared/table-players-button";
import { usePlayers } from "../shared/table-players";
import { partyName } from "../shared/hero-name";
import { handoff, partySeats } from "../dungeon-sandbox/handoff";
import { QuestThumb } from "./quest-thumb";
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
  readInitiativeActor,
  type GameState,
} from "@ddbg/engine";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import { useDungeonStore } from "../dungeon-sandbox/store";
import { adaptQuestMetaFromGame } from "./phase/adapt-quest-meta-from-game";
import {
  adaptGameStateToTabletopWorld,
  resolveEffectiveFlowPhase,
  resolveFlowStepText,
} from "./phase/engine-bridge";
import { planForPhase } from "./phase/phase-zone-plan";
import type { FlowPhaseId } from "./phase/flow-phase";
import { TabletopDetailPanel } from "./sections/tabletop-detail-panel";
import { FormalBattleInitiative } from "./sections/formal-battle-initiative";
import { TabletopPartyColumn } from "./sections/tabletop-party-column";
import { TabletopTopBar } from "./sections/tabletop-top-bar";
import { createFormalDisplayState, formalDetailIsValid } from "./phase/formal-display-state";
import type { TabletopDetailTargetKind } from "./tabletop-detail-types";
import type { TabletopHeroState, TabletopQuestMeta, TabletopState } from "./tabletop-types";
import { mergeTabletopDisplayState } from "./use-tabletop-display-state";
import { useTabletopEntityName } from "./use-tabletop-entity-name";
import { TabletopFormalUiProvider } from "./tabletop-formal-ui-context";
import { questObjectiveProgressLine } from "../shared/quest-objective-line";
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

function changeQuickBattle(enabled: boolean) {
  useDungeonStore.setState({ quickBattle: enabled, quickSummary: "" });
}

function SessionSettings() {
  const game = useDungeonStore((s) => s.game);
  const journal = useDungeonStore((s) => s.journal);
  const party = partySeats(game, journal);
  const dialog = useRef<HTMLDialogElement>(null);
  const quickBattle = useDungeonStore((s) => s.quickBattle);
  return (
    <>
      <button
        type="button"
        className="tt-top__btn"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        战役设置
      </button>
      <dialog className="quest-slots" ref={dialog} aria-label="战役设置">
        <header>
          <h2>战役设置</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            关闭
          </button>
        </header>
        <TablePlayersButton heroes={party.map((id) => partyName(game, id))} />
        <label className="slot-label">
          <input
            type="checkbox"
            checked={quickBattle}
            onChange={(e) => changeQuickBattle(e.currentTarget.checked)}
          />
          快速战斗
        </label>
        <p>仅本页 · 自动衔接本回合步骤，遇补给、饰品或待选决定暂停。下一张先攻仍由你抽取。</p>
      </dialog>
    </>
  );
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
  const quickBattle = useDungeonStore((s) => s.quickBattle);
  const quickSummary = useDungeonStore((s) => s.quickSummary);
  const table = usePlayers((s) => s.table);
  const journal = useDungeonStore((s) => s.journal);
  const storeGame = useDungeonStore((s) => s.game);
  const send = useDungeonStore((s) => s.dispatch);
  const [battleActionHost, setBattleActionHost] = useState<HTMLDivElement | null>(null);
  const beforeEmbark = Boolean(preEmbarkPhase);
  const engineGame: GameState | null = beforeEmbark ? null : storeGame;

  const currentPlayer = engineGame ? handoff(engineGame, journal, table) : undefined;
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
  const selectHero = useCallback(
    (heroId: string) => {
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
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailOpen, closeDetail, tools.rulesOpen, tools.logOpen]);
  const revealedInitiative = useDungeonStore((s) => s.revealedInitiative);
  const storeEvents = useDungeonStore((s) => (s.eventLog.length ? s.eventLog : s.events));

  const formalUiApi = useMemo(
    () => ({
      selectBattleEntity,
      selectRoomCard,
      selectRoomNode,
      selectQuest,
      battleActionHost,
      conditions: journal.conditions,
    }),
    [
      selectBattleEntity,
      selectRoomCard,
      selectRoomNode,
      selectQuest,
      battleActionHost,
      journal.conditions,
    ],
  );

  const explorationObjective =
    engineGame && flowPhase === "dungeonExploration"
      ? questObjectiveProgressLine(engineGame)
      : null;

  const formalResources = useMemo(() => {
    const base = {
      gold: engineGame?.battle?.loot?.gold ?? engineGame?.dungeon?.gold,
      light: engineGame?.battle?.light ?? engineGame?.dungeon?.explorationSetup?.light,
      round: engineGame?.battle?.encounter?.round,
      stagecoachXp: engineGame?.dungeon?.stagecoachXp,
    };
    if (flowPhase !== "dungeonExploration" || !engineGame?.dungeon) return base;
    const d = engineGame.dungeon;
    const firewood = d.darkest?.excavation?.originalRest ?? d.rest;
    const firewoodLabel = firewood
      ? firewood.used
        ? "已弃"
        : d.darkest?.excavation
          ? "挖掘中"
          : "可用"
      : undefined;
    const provisionCount = d.explorationSetup?.provisions.length;
    return {
      ...base,
      ...(provisionCount !== undefined ? { provisionCount } : {}),
      ...(firewoodLabel ? { firewoodLabel } : {}),
    };
  }, [engineGame, flowPhase]);

  const step = engineGame?.battle && battleStep(engineGame.battle);
  const dungeon = engineGame?.dungeon;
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
        detailOpen={detailOpen}
      >
        <TabletopTopBar
          handoff={currentPlayer?.text}
          settings={engineGame && <SessionSettings />}
          formalResources={formalResources}
          phase={flowPhase}
          stepText={step ? `${step.label} · ${step.hint}` : flowStepText}
          quest={state.quest}
          battle={state.battle}
          explorationObjective={explorationObjective}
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
            phase={flowPhase}
            phaseCaption={plan.party}
            heroes={state.heroes}
            activeHeroId={state.ui.activeHeroId}
            compact
            dataSource={beforeEmbark ? "setup" : "engine"}
            handoff={currentPlayer}
            onSelectHero={selectHero}
          />
        )}

        <FormalCenter flowPhase={flowPhase}>{children}</FormalCenter>
        <TabletopDetailPanel
          collapsible
          onClose={closeDetail}
          onCommand={
            engineGame
              ? (command) => {
                  if (useDungeonStore.getState().game !== engineGame) return;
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
            quick={{ enabled: quickBattle, summary: quickSummary, change: changeQuickBattle }}
            fourRoundLimit={encounterForcesRetreatAfterRound(engineGame, 4)}
            encounter={engineGame.battle.encounter}
            revealed={revealedInitiative}
            candidateIds={Object.fromEntries(
              (["hero", "monster"] as const).flatMap((side) => {
                if (!engineGame.battle?.encounter?.deck.includes(side)) return [];
                const actor = readInitiativeActor(engineGame, side);
                return actor ? [[side, actor.id]] : [];
              }),
            )}
            entityName={entityName}
          />
        )}
        {flowPhase === "battle" && (
          <section
            className="tt-dock tt-dock--formal-battle"
            aria-label="行动底栏"
            data-testid="tabletop-action-dock"
          >
            <div ref={setBattleActionHost} className="tt-battle-action-host" />
          </section>
        )}
      </FormalFrame>
    </TabletopFormalUiProvider>
  );
}
