import { useEffect, useMemo, useState } from "react";
import type { GameState } from "@ddbg/engine";
import { useDungeonDisplay } from "../../dungeon-sandbox/store";
import { TokenFace } from "../../battle/battle-insight";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { useTabletopFormalUi } from "../tabletop-formal-ui-context";
import { tableMoment } from "./table-moment";
import { useTableSound, cueForAction } from "./table-sound";
import "./table-moments.css";

export function TableMoments({ game }: { game: GameState }) {
  const action = useDungeonDisplay((s) => s.tableAction);
  const speed = useDungeonDisplay((s) => s.diceSpeed);
  const fast = useDungeonDisplay((s) => s.quickBattle || s.diceSpeed === "fast");
  const feedback = useTabletopFormalUi()?.feedback;
  const moment = useMemo(() => tableMoment(game, action), [game, action]);
  const [closed, close] = useState<typeof action>();
  const home =
    game.dungeon?.hamlet ||
    game.dungeon?.hamletReturn ||
    game.dungeon?.pending?.id.startsWith("dungeon-rest:");
  useTableSound(
    action,
    home ? "embers" : "cellar",
    cueForAction(action, feedback?.impacts ?? [], moment?.sound),
  );
  useEffect(() => {
    if (!action || !moment) return;
    const dismiss = () => close(action);
    const timer = setTimeout(
      dismiss,
      (moment.major ? 3500 : 2200) * (fast ? 0.55 : speed === "slow" ? 1.4 : 1),
    );
    const skip = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !e.defaultPrevented &&
        !(
          e.target instanceof Element &&
          e.target.closest("input,select,button,textarea,[contenteditable]")
        )
      )
        dismiss();
    };
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [action, moment, fast, speed]);
  if (!moment || !action || closed === action) return null;
  const unit = game.battle?.entities.find((u) => u.id === (moment.hero ?? moment.boss));
  return (
    <aside
      aria-live="polite"
      aria-atomic="true"
      className="table-moment"
      data-kind={action.kind}
      data-tone={moment.tone}
      data-major={moment.major}
      data-still={speed === "off"}
      data-testid="table-moment"
      key={moment.title + moment.detail}
    >
      {unit && <TokenFace e={unit} fallback={moment.title[0]!} />}
      {moment.item && (
        <div className="moment-item">
          <CoreboxPrintCardFace deck="trinket" cardId={moment.item} testId="moment-trinket" />
        </div>
      )}
      <div>
        <b>
          {action.kind === "preview" ? "预演 · " : ""}
          {moment.title}
        </b>
        <p>{moment.detail}</p>
      </div>
    </aside>
  );
}
