import { playerText } from "../shared/hero-name";
import { readBasicQuest } from "../../../../packages/data/src/shared/quests/basic-quests";
import {
  type CSSProperties,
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
  type GameEvent,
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
import { RulesReferenceDrawer } from "../shared/rules-reference-drawer";
import { battleStep } from "../battle/battle-step";
import { sceneArt } from "../card-art/campaign-art";
import "./tabletop.css";
import "./campaign.css";
import "../battle/tactical.css";

function CampaignLog({
  events,
  onClose,
  game,
}: {
  game: import("@ddbg/engine").GameState | null | undefined;
  events: readonly GameEvent[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  let round: number | undefined;
  const lines = events
    .map((event, index) => {
      if ("round" in event) round = event.round;
      const group =
        round !== undefined
          ? "战斗 · 第 " + round + " 轮"
          : event.type === "lootResolved" || event.type === "lootRevealed"
            ? "战利品"
            : "战役";
      if (event.type === "battleFinished" || event.type === "battleHalted") round = undefined;
      return {
        group,
        index,
        refused: event.type === "commandRefused",
        text:
          event.type === "resolveTested"
            ? `${event.entityId} · d10 ${event.roll} · ${event.message}`
            : event.message,
      };
    })
    .map((line) => (game ? { ...line, text: playerText(game, line.text) } : line))
    .reverse()
    .filter((line) => line.text.toLowerCase().includes(needle));
  return (
    <div className="tt-log tt-log--open">
      <div className="tt-log__panel" role="region" aria-label="日志抽屉">
        {!events.length ? (
          <p>暂无事件记录</p>
        ) : (
          <>
            <header>
              <input
                autoFocus
                type="search"
                placeholder="搜索战役日志"
                aria-label="搜索战役日志"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="button" onClick={onClose}>
                关闭
              </button>
            </header>
            <p aria-live="polite">{lines.length} 条记录 · 最新在前</p>
            <ul>
              {lines.map((line, i) => (
                <li key={line.index} data-refused={line.refused}>
                  {lines[i - 1]?.group !== line.group && <h4>{line.group}</h4>}
                  {line.text}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

type FormalUiAction =
  | {
      readonly type: "selectDetail";
      readonly kind: TabletopDetailTargetKind;
      readonly targetId: string;
    }
  | { readonly type: "selectHero"; readonly heroId: string }
  | { readonly type: "closeDetail" }
  | { readonly type: "toggleLog" }
  | { readonly type: "toggleAtmosphere" };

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
    case "toggleLog":
      return { ...state, ui: { ...state.ui, logOpen: !state.ui.logOpen } };
    case "toggleAtmosphere":
      return {
        ...state,
        ui: { ...state.ui, atmosphereEnabled: !state.ui.atmosphereEnabled },
      };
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
  questSetupActive = false,
  preEmbarkPhase = null,
  setupHeroes,
  setupQuest,
  children,
}: {
  readonly questSetupActive?: boolean;
  readonly preEmbarkPhase?: FlowPhaseId | null;
  readonly setupHeroes?: readonly TabletopHeroState[];
  readonly setupQuest?: Partial<TabletopQuestMeta>;
  readonly children: ReactNode;
}) {
  const storeGame = useDungeonStore((s) => s.game);
  const [battleActionHost, setBattleActionHost] = useState<HTMLDivElement | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const toggleRules = useCallback(() => setRulesOpen((open) => !open), []);
  const closeRules = useCallback(() => setRulesOpen(false), []);
  const beforeEmbark = questSetupActive || Boolean(preEmbarkPhase);
  const engineGame: GameState | null = beforeEmbark ? null : storeGame;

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
      questSetupActive,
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
      const gold = engineGame.dungeon?.gold;
      if (gold !== undefined) {
        merged = { ...merged, battle: { ...merged.battle, gold } };
      }
      const light = engineGame.battle?.light;
      if (light !== undefined) {
        merged = { ...merged, battle: { ...merged.battle, light } };
      }
    }
    return merged;
  }, [uiBase, engineGame, questSetupActive, preEmbarkPhase, worldPatch, setupQuest]);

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
    if (!detailOpen || rulesOpen || uiBase.ui.logOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector("dialog:modal")
      ) {
        event.preventDefault();
        closeDetail();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailOpen, closeDetail, rulesOpen, uiBase.ui.logOpen]);
  const logTrigger = useRef<HTMLElement | null>(null);
  const toggleLog = useCallback(() => {
    if (!uiBase.ui.logOpen) {
      logTrigger.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (document.activeElement?.closest(".tt-log__panel")) {
      logTrigger.current?.focus();
    }
    dispatchUi({ type: "toggleLog" });
  }, [uiBase.ui.logOpen]);
  useEffect(() => {
    if (!uiBase.ui.logOpen || rulesOpen) return;
    const closeLog = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector("dialog:modal")
      )
        toggleLog();
    };
    document.addEventListener("keydown", closeLog);
    return () => document.removeEventListener("keydown", closeLog);
  }, [uiBase.ui.logOpen, rulesOpen, toggleLog]);
  const toggleAtmosphere = useCallback(() => dispatchUi({ type: "toggleAtmosphere" }), []);

  const revealedInitiative = useDungeonStore((s) => s.revealedInitiative);
  const storeEvents = useDungeonStore((s) => (s.eventLog.length ? s.eventLog : s.events));

  const formalUiApi = useMemo(
    () => ({ selectBattleEntity, selectRoomCard, selectRoomNode, battleActionHost }),
    [selectBattleEntity, selectRoomCard, selectRoomNode, battleActionHost],
  );

  const explorationObjective =
    engineGame && flowPhase === "dungeonExploration"
      ? questObjectiveProgressLine(engineGame)
      : null;

  const formalResources = useMemo(() => {
    const base = {
      gold: engineGame?.dungeon?.gold,
      light: engineGame?.battle?.light ?? engineGame?.dungeon?.explorationSetup?.light,
      round: engineGame?.battle?.encounter?.round,
      stagecoachXp: engineGame?.dungeon?.stagecoachXp,
    };
    if (flowPhase !== "dungeonExploration" || !engineGame?.dungeon) return base;
    const d = engineGame.dungeon;
    const firewood = d.darkest?.excavation?.originalRest ?? d.rest;
    const firewoodLabel = firewood ? (firewood.used ? "柴火已弃" : "柴火可用") : undefined;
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
      <div
        className={[
          "tt-root",
          "tt-root--formal",
          detailOpen ? "tt-root--detail-open" : "",
          state.ui.atmosphereEnabled ? "tt-root--atmosphere" : "tt-root--flat",
          `tt-root--phase-${flowPhase}`,
        ].join(" ")}
        data-testid="tabletop-view"
        data-phase={flowPhase}
        data-formal-flow="1"
        data-planning={beforeEmbark}
        style={
          state.ui.atmosphereEnabled
            ? ({
                "--location-art": sceneArt(scene),
                backgroundImage: `linear-gradient(#09080720,#0908074a 42%,#090807eb 94%),${sceneArt(scene)}`,
              } as CSSProperties)
            : undefined
        }
      >
        <TabletopTopBar
          formalResources={formalResources}
          phase={flowPhase}
          stepText={step ? `${step.label} · ${step.hint}` : flowStepText}
          quest={state.quest}
          battle={state.battle}
          explorationObjective={explorationObjective}
          onToggleLog={toggleLog}
          logOpen={state.ui.logOpen}
          onToggleAtmosphere={toggleAtmosphere}
          atmosphereEnabled={state.ui.atmosphereEnabled}
          onToggleRules={toggleRules}
          rulesOpen={rulesOpen}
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
            onSelectHero={selectHero}
          />
        )}

        <section
          className="tt-formal-center tt-phase-surface"
          aria-label="正式流程主区"
          data-testid="tabletop-formal-center"
        >
          <div key={flowPhase} className="tt-formal-center__scroll">
            {children}
          </div>
        </section>

        <TabletopDetailPanel
          collapsible
          onClose={closeDetail}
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

        {state.ui.logOpen && (
          <CampaignLog
            game={engineGame}
            events={engineGame ? storeEvents : []}
            onClose={toggleLog}
          />
        )}
        <RulesReferenceDrawer open={rulesOpen} onClose={closeRules} />
      </div>
    </TabletopFormalUiProvider>
  );
}
