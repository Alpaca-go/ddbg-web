import type { BattleEntity } from "@ddbg/engine";
import { TokenFace } from "../../battle/battle-insight";
import { stanceLabelZh } from "../tabletop-stance-label";
import { CampaignIcon } from "../../card-art/campaign-art";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTabletopFormalUi } from "../tabletop-formal-ui-context";

const tabs = [
  ["skills", "技能"],
  ["move", "移动"],
  ["stance", "换姿态"],
  ["room", "房间与任务"],
  ["loot", "战利品"],
  ["provisions", "补给"],
] as const;
export type BattleTab = (typeof tabs)[number][0];

/** 控件仍由 BattleView 持有，仅将正式流程的表现放入底栏。 */
export function BattleActionsSurface({
  recapHost,
  formal,
  tab,
  onTab,
  supplyInspection,
  awaitingDraw,
  heroTurn,
  actor,
  actions,
  supplies,
  caption,
  concluding,
  children,
}: {
  readonly formal: boolean;
  readonly recapHost?: HTMLDivElement | null;
  readonly tab: BattleTab;
  readonly onTab: (tab: BattleTab) => void;
  readonly awaitingDraw: boolean;
  readonly supplyInspection: {
    open: boolean;
    available: boolean;
    decision: string | undefined;
    panel: ReactNode;
    toggle: () => void;
  } | null;
  readonly heroTurn: boolean;
  readonly actor: BattleEntity | undefined;
  readonly actions: number | undefined;
  readonly supplies: number;
  readonly caption: string;
  readonly concluding?: boolean;
  readonly children: ReactNode;
}) {
  const ui = useTabletopFormalUi();
  const body = useRef<HTMLDivElement>(null);
  const host = recapHost ?? ui?.battleActionHost;
  useLayoutEffect(() => {
    if (!host || !body.current) return;
    body.current.scrollTop = 0;
    for (const panel of body.current.querySelectorAll(".turn-stock, .turn-decision"))
      panel.scrollTop = 0;
    const active = document.activeElement;
    if (
      (!active || active === document.body || active.matches(":disabled")) &&
      !document.querySelector("dialog:modal,.tt-root--detail-open,.tt-log__panel")
    )
      body.current.focus({ preventScroll: true });
  }, [host, tab, actor?.id, actions, caption, supplyInspection?.open, supplyInspection?.decision]);
  if (!formal)
    return (
      <aside className="panel actions" aria-label="行动面板">
        {children}
      </aside>
    );
  if (!host || !ui) return null;
  return createPortal(
    <aside className="actions tt-battle-actions" aria-label="行动面板" data-active-tab={tab}>
      <div className="tt-battle-actions__header">
        <div className="action-owner" data-side={actor?.side}>
          {actor && (
            <button
              type="button"
              className="actor-portrait"
              aria-label="查看当前行动者"
              onClick={() => ui.selectBattleEntity?.(actor.side, actor.id)}
            >
              <TokenFace e={actor} fallback={caption.slice(0, 1)} />
            </button>
          )}
          <strong data-testid="turn-status">
            <span data-testid="tabletop-turn-actor">{caption}</span>
            {actor && (
              <small>
                {actor.stance && stanceLabelZh(actor.stance)} · 区域 {actor.areaId}
              </small>
            )}
          </strong>
          {actions !== undefined && (
            <span className="actions-left" aria-hidden="true">
              {Array.from({ length: actions }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          )}
        </div>
        {concluding ? (
          <span className="remaining-supplies">剩余补给 {supplies}</span>
        ) : supplyInspection ? (
          <button
            type="button"
            aria-expanded={supplyInspection.open}
            aria-controls="battle-turn-stock"
            className="inspect-battle-stock"
            onClick={supplyInspection.toggle}
          >
            <CampaignIcon name="supplies" />
            {supplyInspection.open
              ? "收起补给"
              : supplyInspection.available
                ? "使用补给"
                : "查看补给"}{" "}
            · {supplies}
          </button>
        ) : (
          <div role="tablist" aria-label="战斗行动分页">
            {tabs
              .filter(([id]) => heroTurn || id === "provisions")
              .map(([id, label]) => (
                <button
                  key={id}
                  id={`battle-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  aria-controls="battle-action-panel"
                  tabIndex={tab === id ? 0 : -1}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const buttons = [
                      ...event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                        "button:not(:disabled)",
                      ),
                    ];
                    const offset = event.key === "ArrowRight" ? 1 : -1;
                    const next =
                      buttons[
                        (buttons.indexOf(event.currentTarget) + offset + buttons.length) %
                          buttons.length
                      ]!;
                    next.focus();
                    next.click();
                  }}
                  onClick={() => onTab(id)}
                >
                  {(id === "provisions" || id === "move" || id === "room") && (
                    <CampaignIcon
                      name={id === "provisions" ? "supplies" : id === "move" ? "statusmove" : "map"}
                    />
                  )}
                  {label}
                  {id === "provisions" && <small aria-hidden="true"> {supplies}</small>}
                </button>
              ))}
          </div>
        )}
      </div>
      <div
        ref={body}
        id="battle-action-panel"
        tabIndex={-1}
        className="tt-battle-actions__body"
        data-read-only={
          supplyInspection && !supplyInspection.available && !supplyInspection.open
            ? true
            : undefined
        }
        data-window={
          supplyInspection
            ? awaitingDraw
              ? "initiative"
              : heroTurn
                ? "hero"
                : "monster"
            : undefined
        }
        role={concluding || supplyInspection ? "group" : "tabpanel"}
        aria-label={
          concluding
            ? "战斗收尾"
            : supplyInspection
              ? awaitingDraw
                ? "先攻与补给"
                : heroTurn
                  ? "待选决策"
                  : "怪物行动"
              : undefined
        }
        aria-labelledby={concluding || supplyInspection ? undefined : `battle-tab-${tab}`}
      >
        {supplyInspection ? (
          <>
            <div key={actor?.id ?? "draw"} className="turn-decision">
              {children}
            </div>
            <div className="turn-stock" id="battle-turn-stock">
              {supplyInspection.panel}
            </div>
          </>
        ) : (
          children
        )}
      </div>
    </aside>,
    host,
  );
}
