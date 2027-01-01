import { useLayoutEffect, useRef } from "react";
import type { Command } from "@ddbg/engine";
import { useDungeonDisplay } from "../../dungeon-sandbox/store";
import { heroSkillTitle, playerEvent } from "../../dungeon-sandbox/player-event";
import { partyName } from "../../shared/hero-name";
import { TokenFace } from "../../battle/battle-insight";
import { useTabletopFormalUi } from "../tabletop-formal-ui-context";
import "./turn-review.css";

export function stepName(command: Command) {
  switch (command.type) {
    case "playHeroSkill":
    case "playHeroSkillEmptyArea":
    case "playHeroSkillTargets":
      return heroSkillTitle(command.skillId);
    case "moveHero":
      return command.path.length ? "移至 " + command.path.at(-1) : "原地移动";
    case "changeStance":
      return "换姿态";
    case "interactLoot":
      return "拾取战利品";
    case "useCoreTrinket":
      return "使用饰品";
    case "useProvision":
      return "使用补给";
    case "resolveChoice":
      return command.choiceId.startsWith("turn-start:") ? "回合开始" : "确认选择";
    default:
      return "战斗操作";
  }
}

export function TurnReview() {
  const feedback = useTabletopFormalUi()?.feedback;
  const { plan, game, undoAction, commitTurn } = useDungeonDisplay((s) => s);
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!document.querySelector("dialog:modal,.tt-detail,.tt-log__panel"))
      root.current?.focus({ preventScroll: true });
  }, []);
  if (!plan?.ready) return null;
  const actor = game.battle!.entities.find((e) => e.id === plan.actorId);
  const name = partyName(game, plan.actorId);
  const end = plan.steps.at(-1)!.game.battle?.encounter?.turn;
  return (
    <section className="turn-review" ref={root} tabIndex={-1} aria-label="英雄回合预演">
      <header>
        {actor && <TokenFace e={actor} fallback={name.slice(0, 1)} />}
        <strong>{name} · 回合预演</strong>
        <span>
          {end?.type === "finished"
            ? end.outcome === "victory"
              ? "预计胜利"
              : "预计撤退"
            : "待确认"}
        </span>
      </header>
      <ol>
        {plan.steps.map((step, i) => {
          const label = stepName(step.commands.at(-1)!);
          const result = feedback?.lines.find(
            (line) => line.preview && step.events.includes(line.source),
          );
          const detail = result
            ? [result.detail]
            : step.events
                .filter(
                  (e) =>
                    e.type !== "turnEnded" &&
                    e.type !== "roundStarted" &&
                    e.type !== "battleFinished",
                )
                .map((e) => playerEvent(step.game, e))
                .filter(Boolean);
          return (
            <li key={i}>
              <b>{label}</b>
              {detail.length > 0 && <p>{[...new Set(detail)].join(" · ")}</p>}
            </li>
          );
        })}
      </ol>
      <p>结束回合后，以上操作才会生效并写入进度。</p>
      <footer>
        <button type="button" onClick={undoAction}>
          撤销上一步
        </button>
        <button type="button" data-intent="primary" onClick={commitTurn}>
          结束回合
        </button>
      </footer>
    </section>
  );
}
