import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { GameEvent, GameState } from "@ddbg/engine";
import { RulesReferenceDrawer } from "../shared/rules-reference-drawer";
import { CampaignLog, type HistoryLoader } from "./sections/campaign-log";
import type { FlowPhaseId } from "./phase/flow-phase";
import { sceneArt } from "../card-art/campaign-art";
import { useTabletopFormalUi } from "./tabletop-formal-ui-context";
import "./tabletop.css";
import "./campaign.css";
import "../battle/tactical.css";

export function useFormalTools() {
  const [atmosphereEnabled, setAtmosphereEnabled] = useState(true);
  const [logOpen, setLogOpen] = useState(false);
  const [reference, setReference] = useState<"rules" | "guide" | null>(null);
  const rulesOpen = reference !== null;
  const onToggleRules = useCallback(() => setReference((open) => (open ? null : "rules")), []);
  const openGuide = useCallback(() => setReference("guide"), []);
  const closeRules = useCallback(() => setReference(null), []);
  const logTrigger = useRef<HTMLElement | null>(null);
  const toggleLog = useCallback(() => {
    if (!logOpen) {
      logTrigger.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (document.activeElement?.closest(".tt-log__panel")) {
      logTrigger.current?.focus();
    }
    setLogOpen(!logOpen);
  }, [logOpen]);
  useEffect(() => {
    if (!logOpen || rulesOpen) return;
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
  }, [logOpen, rulesOpen, toggleLog]);
  const toggleAtmosphere = useCallback(() => setAtmosphereEnabled((enabled) => !enabled), []);

  return {
    logOpen,
    atmosphereEnabled,
    rulesOpen,
    openGuide,
    guideFirst: reference === "guide",
    onToggleRules,
    closeRules,
    onToggleLog: toggleLog,
    onToggleAtmosphere: toggleAtmosphere,
  };
}

export type FormalTools = ReturnType<typeof useFormalTools>;

export function FormalFrame({
  tools,
  scene,
  flowPhase,
  engineGame = null,
  events = [],
  logLimit,
  loadHistory,
  describeEvent,
  detailOpen = false,
  children,
}: {
  tools: FormalTools;
  scene: string;
  flowPhase: FlowPhaseId;
  engineGame?: GameState | null;
  events?: readonly GameEvent[];
  logLimit?: number;
  loadHistory?: HistoryLoader | undefined;
  describeEvent?: (event: GameEvent) => string;
  detailOpen?: boolean;
  children: ReactNode;
}) {
  const owner = useTabletopFormalUi()?.currentOwner;
  const firstClickOwner = useRef<string | undefined>(undefined);
  const keyOwner = useRef<string | undefined>(undefined);
  // 只阻止同一次连续输入越过交接。单击、独立按键和同一人的连选不受影响。
  const crossed = (first: string | undefined) => first !== undefined && first !== owner;
  return (
    <div
      onMouseDownCapture={(e) => {
        if (e.detail > 1 && crossed(firstClickOwner.current)) e.preventDefault();
      }}
      onClickCapture={(e) => {
        if (e.detail === 1) firstClickOwner.current = owner;
        if (e.detail > 1 && crossed(firstClickOwner.current)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (!e.repeat) keyOwner.current = owner;
        else if (crossed(keyOwner.current)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={[
        "tt-root",
        "tt-root--formal",
        detailOpen ? "tt-root--detail-open" : "",
        tools.atmosphereEnabled ? "tt-root--atmosphere" : "tt-root--flat",
        `tt-root--phase-${flowPhase}`,
      ].join(" ")}
      data-testid="tabletop-view"
      data-phase={flowPhase}
      data-formal-flow="1"
      data-planning={!engineGame}
      style={
        tools.atmosphereEnabled
          ? ({
              "--location-art": sceneArt(scene),
              backgroundImage: `linear-gradient(#09080720,#0908074a 42%,#090807eb 94%),${sceneArt(scene)}`,
            } as CSSProperties)
          : undefined
      }
    >
      {children}
      {tools.logOpen && (
        <CampaignLog
          describe={describeEvent}
          events={events}
          limit={logLimit}
          load={loadHistory}
          onClose={tools.onToggleLog}
        />
      )}
      <RulesReferenceDrawer
        open={tools.rulesOpen}
        guideFirst={tools.guideFirst}
        onClose={tools.closeRules}
        phase={flowPhase}
      />
    </div>
  );
}

export function FormalCenter({
  flowPhase,
  children,
}: {
  flowPhase: FlowPhaseId;
  children: ReactNode;
}) {
  return (
    <section
      className="tt-formal-center tt-phase-surface"
      aria-label="正式流程主区"
      data-testid="tabletop-formal-center"
    >
      <div key={flowPhase} className="tt-formal-center__scroll">
        {children}
      </div>
    </section>
  );
}
