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
  return (
    <section
      className="panel expedition-plan"
      aria-label="出征准备"
      data-testid="expedition-prep-section"
    >
      <header className="expedition-prep-header">
        <div>
          <p className="eyebrow">EXPEDITION</p>
          <h1>出征准备</h1>
          <p>选择任务，进入地牢后领取开局补给。</p>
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
