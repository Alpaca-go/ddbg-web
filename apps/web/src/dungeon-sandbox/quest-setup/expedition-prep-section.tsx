import { useEffect, useRef } from "react";
import { focusNewDecision } from "../expedition/focus-new-decision";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
import type { QuestCardOption } from "./quest-card-field";
import { QuestCardField, QuestSelectionSummary } from "./quest-card-field";
import type { ReactNode } from "react";

export function ExpeditionPrepSection({
  summary,
  startingGold,
  quests,
  questId,
  onQuestIdChange,
  onBack,
  onEmbark,
  error,
  canEmbark,
  drawControls,
  seed,
  seedControls,
  awaitingDraw = false,
}: {
  readonly quests: readonly QuestCardOption[];
  readonly summary?: ReactNode;
  readonly questId: BasicQuestId | null;
  readonly startingGold?: number;
  readonly onQuestIdChange: (id: BasicQuestId) => void;
  readonly onBack: () => void;
  readonly onEmbark: () => void;
  readonly error: string;
  readonly canEmbark: boolean;
  readonly drawControls?: ReactNode;
  readonly seed?: number | null;
  readonly seedControls?: ReactNode;
  readonly awaitingDraw?: boolean;
}) {
  const choosing = !awaitingDraw && quests.length === 2;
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
      <div className="expedition-plan__body">
        <header className="expedition-prep-header">
          <div>
            <h1>出征准备</h1>
            <p>
              {awaitingDraw
                ? "先抽 2 张任务卡，再选 1 张出征。"
                : choosing
                  ? questId
                    ? "出征前仍可改选任务。"
                    : "选择一张任务卡，出征时永久弃置另一张。"
                  : "选择任务，进入地牢后领取开局补给。"}
            </p>
          </div>
        </header>
        <div className="expedition-plan__settings">
          <details>
            <summary>高级选项 · 战役种子</summary>
            <small>当前种子 {seed ?? "待填写"}</small>
            {seedControls}
          </details>
          {drawControls}
        </div>
        {awaitingDraw ? (
          summary
        ) : (
          <details className="team-check">
            <summary>查看出征设置与技能</summary>
            {startingGold !== undefined && (
              <p>起始 {startingGold} 金 · 公会基础升级费为技能 2 XP 和 1 金，英雄 4 XP 和 2 金。</p>
            )}
            {summary}
          </details>
        )}
        {!awaitingDraw && (
          <QuestCardField quests={quests} questId={questId} onQuestIdChange={onQuestIdChange} />
        )}

        {error && <p role="alert">{error}</p>}
      </div>
      <div className="expedition-prep-actions">
        <button type="button" onClick={onBack}>
          返回建队
        </button>
        {choosing && <QuestSelectionSummary quests={quests} selected={questId} />}
        {(awaitingDraw || (choosing && !questId)) && (
          <span className="expedition-hint">
            {awaitingDraw ? "先抽取任务卡" : "请先选择要保留的任务"}
          </span>
        )}
        <button
          type="button"
          onClick={onEmbark}
          className="campaign-primary"
          disabled={!canEmbark || awaitingDraw}
          title={
            awaitingDraw
              ? "先抽取任务卡"
              : choosing && !questId
                ? "先选择要保留的任务"
                : error || undefined
          }
        >
          进入地牢
        </button>
      </div>
    </section>
  );
}
