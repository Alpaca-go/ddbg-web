import type { GameState, Command } from "../core/command";
import { playHeroSkill, type PlayHeroSkillCommand } from "./battle";
import { playHeroSkillTargets, type PlayHeroSkillTargetsCommand } from "./battle-hero-targets";

import { playHeroSkillEmptyArea } from "./battle-empty-area";
import { moveHero } from "./battle-hero-movement";
import { runTrinketCommand } from "../trinkets/trinket-reactions";

export type HeroAction = Extract<
  Command,
  { type: "moveHero" | "playHeroSkill" | "playHeroSkillTargets" | "playHeroSkillEmptyArea" }
>;

// 只走正式命令共用的前置校验。速度按可用上限展示，饰品选择与落地效果留到提交时。
export function checkHeroAction(state: GameState, command: HeroAction) {
  const b = state.battle;
  const d = state.dungeon;
  if (
    !b ||
    b.pending ||
    b.shuffleIntents.length ||
    state.inventoryOverflowHold ||
    state.inventoryOverflowTurn ||
    d?.pending ||
    d?.deathTrinketChoice ||
    d?.replacementPreparation ||
    d?.campaignFailure
  )
    return { reason: "请先处理当前战斗或待选决定", mustMove: false };
  const result = runTrinketCommand(state, command, (input) => {
    switch (command.type) {
      case "moveHero":
        return moveHero(input, command, "validate");
      case "playHeroSkill":
        return playHeroSkill(input, command, undefined, undefined, "validate");
      case "playHeroSkillTargets":
        return playHeroSkillTargets(input, command, undefined, undefined, "validate");
      case "playHeroSkillEmptyArea":
        return playHeroSkillEmptyArea(input, command, "validate");
    }
  });
  return {
    reason: result.events.find((e) => e.type === "commandRefused")?.message,
    mustMove: result.events.some((e) => e.type === "heroMoved" && e.mustMove),
  };
}

// 使用和饰品窗口相同的只读试算。每个骰面权重相等，绝不读取下一骰。
// 方向、距离等前置选择尚未完成时不猜测结果。
export function heroSkillForecast(
  state: GameState,
  command: PlayHeroSkillCommand | PlayHeroSkillTargetsCommand,
) {
  const outcomes = Array.from({ length: 10 }, (_, index) => {
    const preview = {
      roll: index + 1,
      preview: true,
      modifiers: { accuracy: 0, crit: 0 },
    } as const;
    const result =
      command.type === "playHeroSkill"
        ? playHeroSkill(state, command, undefined, preview)
        : playHeroSkillTargets(state, command, undefined, preview);
    const event = result.events.find(
      (e) => e.type === "heroSkillResolved" || e.type === "heroSkillTargetsResolved",
    );
    if (!event) return [];
    return event.type === "heroSkillResolved" ? [event.resolution] : event.resolutions;
  });
  if (outcomes.some((row) => !row.length)) return [];
  return outcomes[0]!.map(({ targetId }) => {
    const rows = outcomes.flatMap((row) => row.filter((r) => r.targetId === targetId));
    const amounts = (outcome: "hit" | "crit" | null) => [
      ...new Set(
        rows
          .filter((r) => r.outcome === outcome)
          .flatMap((r) => {
            const amount = r.damageDealt ?? r.printedAmount;
            return amount === null ? [] : [amount];
          }),
      ),
    ];
    return {
      targetId,
      effect: rows.find((r) => r.effect)?.effect,
      rolled: rows.some((r) => r.outcome !== null),
      hits: rows.filter((r) => r.outcome === "hit" || r.outcome === "crit").length,
      criticals: rows.filter((r) => r.outcome === "crit").length,
      hit: amounts("hit"),
      critical: amounts("crit"),
      fixed: amounts(null),
      riposte: Math.max(...rows.map((r) => r.riposteDamage ?? 0)),
    };
  });
}
