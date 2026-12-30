import { useEffect, useRef } from "react";
import { focusNewDecision } from "../expedition/focus-new-decision";
import "./expedition-prep.css";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
import type { QuestCardOption } from "./quest-card-field";
import { QuestCardField } from "./quest-card-field";
import type { ReactNode } from "react";

export function ExpeditionPrepSection({
  quests,
  questId,
  onQuestIdChange,
  onBack,
  onEmbark,
  error,
  canEmbark,
  drawControls,
  seedControls,
  awaitingDraw = false,
}: {
  readonly quests: readonly QuestCardOption[];
  readonly questId: BasicQuestId;
  readonly onQuestIdChange: (id: BasicQuestId) => void;
  readonly onBack: () => void;
  readonly onEmbark: () => void;
  readonly error: string;
  readonly canEmbark: boolean;
  readonly drawControls?: ReactNode;
  readonly seedControls?: ReactNode;
  readonly awaitingDraw?: boolean;
}) {
  const choosing = !awaitingDraw && quests.length === 2;
  const current = choosing ? quests.find((q) => q.id === questId) : undefined;
  const plan = useRef<HTMLElement>(null);
  useEffect(() => {
    if (choosing) focusNewDecision(plan.current?.querySelector<HTMLElement>(".quest-pair") ?? null);
  }, [choosing]);
  return (
    <section
      ref={plan}
      data-draw={awaitingDraw ? "ready" : choosing ? "choosing" : "sandbox"}
      className="panel expedition-plan"
      aria-label="出征准备"
      data-testid="expedition-prep-section"
    >
      <header className="expedition-prep-header">
        <div>
          <p className="eyebrow">EXPEDITION</p>
          <h1>出征准备</h1>
          <p>
            {awaitingDraw
              ? "抽取 2 张任务卡，选择一张出征。"
              : choosing
                ? "点任务名选择保留的卡。进入地牢后，另一张将永久弃置。"
                : "选择任务，进入地牢后领取开局补给。"}
          </p>
        </div>
      </header>
      <div className="expedition-plan__settings">
        <details>
          <summary>高级选项 · 战役种子</summary>
          {seedControls}
        </details>
        {drawControls}
      </div>
      {!awaitingDraw && (
        <QuestCardField quests={quests} questId={questId} onQuestIdChange={onQuestIdChange} />
      )}

      {error && <p role="alert">{error}</p>}
      <div className="expedition-prep-actions">
        <button type="button" onClick={onBack}>
          返回建队
        </button>
        {current && (
          <span className="quest-kept" aria-live="polite">
            本次出征 <strong>{current.name}</strong>
          </span>
        )}
        <button
          type="button"
          onClick={onEmbark}
          className="campaign-primary"
          disabled={!canEmbark || awaitingDraw}
        >
          进入地牢
        </button>
      </div>
    </section>
  );
}
