import { CampaignIcon } from "../../card-art/campaign-art";
import type { ReactNode } from "react";
import type { QuestThumb } from "../quest-thumb";
import { FLOW_PHASE_BREADCRUMB, flowPhaseLabel, type FlowPhaseId } from "../phase/flow-phase";
import type { TabletopQuestMeta, TabletopBattleMeta } from "../tabletop-types";

const tips: Record<FlowPhaseId, string> = {
  questSetup: "用队伍战术检查当前站位。锁定技能后，仍可拖动头像调整阵型。",
  expeditionPrep: "核对出征地点、地图与经验条件。进入地牢后再处理威胁和补给。",
  dungeonExploration:
    "红框是已揭示的危险，金旗是队伍。选路线时点绿框，或用 Tab 定位、回车选定。点已揭示房间可查详情。",
  battle:
    "选移动后沿亮框逐步规划。感叹号提示地形风险，弯箭头代表只能经过。点棋子选择目标，按 Esc 取消预选。待选决定点选即提交。",
  questReturn: "先核对任务收益，再处理意志与替补。兑换前可以使用补给，确认后发放经验。",
  hamlet: "查看今日可行动英雄，点建筑筛选可用服务。再次点同一建筑可恢复全部行动。",
};
function phaseContextLine(phase: FlowPhaseId, quest: TabletopQuestMeta, stepText: string): string {
  const phaseName = flowPhaseLabel(phase);
  switch (phase) {
    case "questSetup":
      return `${phaseName} · 战役 ${quest.actLabel} · 难度（占位） · ${stepText}`;
    case "hamlet":
      return `${phaseName} · ${quest.actLabel} · 准备天数 1–4（占位） · ${stepText}`;
    case "expeditionPrep":
      return `${phaseName} · 任务候选 ×2（占位） · ${stepText}`;
    case "questReturn":
      return `${phaseName} · ${quest.questLabel} · ${stepText}`;
    case "dungeonExploration":
      return `${phaseName} · ${quest.locationLabel} · ${quest.dungeonLevel} · ${quest.questLabel} · ${quest.xpProgress} · ${stepText}`;
    case "battle":
      return `${phaseName} · ${quest.locationLabel} · DL · 任务 ${quest.xpProgress} · 已清理 ${quest.roomsCleared}/${quest.roomTotal} · ${stepText}`;
    default:
      return `${phaseName} · ${stepText}`;
  }
}

export function TabletopTopBar({
  overview,
  handoff,
  formalResources,
  phase,
  stepText,
  quest,
  battle,
  explorationObjective,
  onToggleLog,
  logOpen,
  onToggleAtmosphere,
  atmosphereEnabled,
  onToggleRules,
  rulesOpen = false,
  questThumb: Thumb,
  onSelectQuest,
  questDetailSelected,
}: {
  readonly overview?: ReactNode;
  readonly handoff?: string | undefined;
  readonly formalResources?: {
    gold: number | undefined;
    light: number | undefined;
    round: number | undefined;
    stagecoachXp: number | undefined;
    provisionCount?: number;
    firewoodLabel?: string;
  };
  readonly phase: FlowPhaseId;
  readonly stepText: string;
  readonly quest: TabletopQuestMeta;
  readonly battle: TabletopBattleMeta;
  readonly explorationObjective?: string | null;
  readonly onToggleLog: () => void;
  readonly logOpen?: boolean;
  readonly onToggleAtmosphere: () => void;
  readonly atmosphereEnabled: boolean;
  readonly onToggleRules?: () => void;
  readonly rulesOpen?: boolean;
  readonly questThumb?: typeof QuestThumb;
  readonly onSelectQuest?: () => void;
  readonly questDetailSelected?: boolean;
}) {
  const headline = stepText.split(/[；。]/)[0] ?? stepText;
  const contextLine = formalResources
    ? headline.startsWith(flowPhaseLabel(phase))
      ? headline
      : `${flowPhaseLabel(phase)} · ${phase === "battle" ? headline.split(" · ")[0] : headline}`
    : phaseContextLine(phase, quest, stepText);
  const light = formalResources ? formalResources.light : battle.light;

  return (
    <header className="tt-top" data-testid="tabletop-top-bar">
      {formalResources && (
        <div className="campaign-brand">
          <CampaignIcon name="mark" />
          <div>
            暗黑地牢<small>Darkest Dungeon</small>
          </div>
        </div>
      )}
      <nav className="tt-phase-nav" aria-label="战役阶段" data-testid="phase-breadcrumb">
        <ol>
          {FLOW_PHASE_BREADCRUMB.map((item, index) => {
            const current = item.id === phase;
            return (
              <li
                key={item.id}
                data-testid={`phase-crumb-${item.id}`}
                aria-current={current ? "step" : undefined}
                className={
                  current ? "tt-phase-nav__item tt-phase-nav__item--active" : "tt-phase-nav__item"
                }
              >
                {item.label}
                {index < FLOW_PHASE_BREADCRUMB.length - 1 && (
                  <span className="tt-phase-nav__sep" aria-hidden="true">
                    ›
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="tt-top__status">
        {formalResources ? (
          <details key={phase} className="tt-top__goal">
            <summary data-testid="tabletop-flow-step" title={stepText}>
              {handoff && (
                <span className="handoff" aria-live="polite" data-testid="player-handoff">
                  {handoff}{" "}
                </span>
              )}
              {contextLine}
            </summary>
            <p>
              {stepText}
              <span className="phase-tip">操作提示 {tips[phase]}</span>
            </p>
          </details>
        ) : (
          <p className="tt-top__context" data-testid="tabletop-flow-step" title={contextLine}>
            {contextLine}
          </p>
        )}

        <div className="tt-top__resources">
          <div className="tt-resource" data-asset-type="punchboard_token">
            {formalResources && <CampaignIcon name="gold" />}
            <span className="tt-resource__label">金币</span>
            <strong data-testid="tabletop-gold">
              {formalResources ? (formalResources.gold ?? "—") : battle.gold}
            </strong>
          </div>
          {(phase === "dungeonExploration" || phase === "battle") && (
            <div className="tt-light" aria-label="光照 0–5">
              <span className="tt-resource__label">光照</span>
              <ol className="tt-light__track">
                {[5, 4, 3, 2, 1, 0].map((n) => (
                  <li
                    key={n}
                    className={n === light ? "tt-light__pip tt-light__pip--on" : "tt-light__pip"}
                  >
                    {n}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {phase === "hamlet" && (
            <div className="tt-resource" data-asset-type="punchboard_token">
              <span className="tt-resource__label">驿站 XP</span>
              <strong>{formalResources?.stagecoachXp ?? "—"}</strong>
            </div>
          )}
          {!formalResources && phase === "expeditionPrep" && (
            <div className="tt-resource muted tt-top__resource-note">补给骰 8/16 · 柴火 2</div>
          )}
          {!formalResources && phase === "battle" && (
            <div className="tt-resource">
              <span className="tt-resource__label">回合</span>
              <strong>{battle.round}/4</strong>
            </div>
          )}
          {phase === "dungeonExploration" && explorationObjective && (
            <div
              className="tt-resource tt-top__quest-progress"
              data-testid="tabletop-quest-progress"
            >
              <span className="tt-resource__label">任务进度</span>
              <strong title={explorationObjective}>
                {quest.xpProgress && quest.xpProgress !== "—"
                  ? quest.xpProgress
                  : explorationObjective}
              </strong>
            </div>
          )}
          {phase === "dungeonExploration" && formalResources?.provisionCount !== undefined && (
            <div className="tt-resource" data-testid="tabletop-provision-count">
              <CampaignIcon name="supplies" />
              <span className="tt-resource__label">补给</span>
              <strong>{formalResources.provisionCount}/16</strong>
            </div>
          )}
          {phase === "dungeonExploration" && formalResources?.firewoodLabel && (
            <div className="tt-resource" data-testid="tabletop-firewood">
              <span className="tt-resource__label">柴火</span>
              <strong>{formalResources.firewoodLabel}</strong>
            </div>
          )}
          {Thumb && (phase === "dungeonExploration" || phase === "battle") && (
            <Thumb
              cardId={quest.questCardId}
              caption={quest.questLabel}
              {...(onSelectQuest ? { onSelect: onSelectQuest, selected: questDetailSelected } : {})}
            />
          )}
        </div>
      </div>
      <div className="campaign-tools">
        {overview}
        {onToggleRules && (
          <button
            type="button"
            className="tt-top__btn"
            aria-expanded={rulesOpen}
            onClick={onToggleRules}
            data-testid="tabletop-rules-btn"
            title="查找卡面图标和各阶段新手指引"
          >
            {formalResources && <CampaignIcon name="rules" />}规则速查
          </button>
        )}
        <button type="button" className="tt-top__btn" aria-expanded={logOpen} onClick={onToggleLog}>
          {formalResources && <CampaignIcon name="journal" />}日志
        </button>
        <button
          type="button"
          className="tt-top__btn"
          aria-pressed={atmosphereEnabled}
          onClick={onToggleAtmosphere}
          title={formalResources ? "切换桌面氛围" : "V-06：切换木桌烛光氛围（纯 CSS）"}
        >
          {formalResources && <CampaignIcon name="torch" />}氛围{atmosphereEnabled ? "开" : "关"}
        </button>
      </div>
    </header>
  );
}
