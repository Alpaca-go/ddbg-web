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
  embarking,
  drawControls,
  awaitingDraw = false,
}: {
  readonly quests: readonly QuestCardOption[];
  readonly questId: BasicQuestId;
  readonly onQuestIdChange: (id: BasicQuestId) => void;
  readonly onBack: () => void;
  readonly onEmbark: () => void;
  readonly error: string;
  readonly embarking: boolean;
  readonly drawControls?: ReactNode;
  readonly awaitingDraw?: boolean;
}) {
  const prepSteps = ["抽取/选定任务", "迫近威胁与版图", "开局八颗补给", "进入地牢"];
  const activeStep = awaitingDraw ? 0 : 1;

  return (
    <section
      className="ov-frame"
      style={{ padding: "1rem" }}
      aria-label="出征准备"
      data-testid="expedition-prep-section"
    >
      <header className="ov-heading">
        <div>
          <p className="ov-eyebrow">02 / EXPEDITION PREPARATION</p>
          <h1>出征准备</h1>
          <p className="ov-heading__sub">
            规则书 p.11–12：选定本趟任务卡 · 确立迫近威胁 · 掷八颗开局补给骰
          </p>
        </div>
      </header>
      <div className="ov-steps" aria-label="出征步骤">
        {prepSteps.map((step, idx) => (
          <div
            key={step}
            className={[
              "ov-step",
              idx < activeStep ? "ov-step--done" : idx === activeStep ? "ov-step--current" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <b>{idx < activeStep ? "✓" : `0${idx + 1}`}</b>
            {step}
          </div>
        ))}
      </div>
      {drawControls}
      {!awaitingDraw && (
        <QuestCardField quests={quests} questId={questId} onQuestIdChange={onQuestIdChange} />
      )}
      <p className="muted" style={{ marginTop: "0.65rem", fontSize: "0.78rem" }}>
        新遗迹战役先确定迫近威胁，再完成开局补给（八颗）；后续任务沿用战役威胁。
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="expedition-prep-actions">
        <button type="button" className="ov-btn-ghost" onClick={onBack} disabled={embarking}>
          返回建队
        </button>
        <button
          type="button"
          className="ov-btn-primary"
          onClick={onEmbark}
          disabled={embarking || awaitingDraw}
        >
          进入地牢
        </button>
      </div>
    </section>
  );
}
