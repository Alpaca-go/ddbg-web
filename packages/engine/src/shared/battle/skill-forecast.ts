import {
  skillCardThresholds,
  heroSkillUsesSelfTarget,
  readPrintedTargets,
} from "../../core/heroes/hero-skill";
import type { GameState, Command } from "../core/command";
import { playHeroSkill, playHeroSkillTargets } from "./battle-skill-flow";
import { type PlayHeroSkillCommand } from "./battle";
import { type PlayHeroSkillTargetsCommand } from "./battle-hero-targets";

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

/** 仅改变假设位置与剩余行动。沿用技能前置校验，不结算入场、被动、挤出或骰面。 */
export function heroSkillsAfterMove(
  state: GameState,
  command: Extract<HeroAction, { type: "moveHero" }>,
) {
  return heroTargetsAfterMove(state, command)?.map((row) => row.skillId);
}

export function heroTargetsAfterMove(
  state: GameState,
  command: Extract<HeroAction, { type: "moveHero" }>,
) {
  const b = state.battle,
    encounter = b?.encounter;
  const actor = b?.entities.find((e) => e.id === command.actorId);
  const destination = command.path.at(-1);
  if (
    !actor ||
    !destination ||
    !b ||
    !encounter ||
    encounter.turn.type !== "hero" ||
    encounter.turn.actions < 2
  )
    return;
  const check = checkHeroAction(state, command);
  if (check.reason || check.mustMove) return;
  const { turn } = encounter;
  const entities = b.entities.map((e) => (e === actor ? { ...actor, areaId: destination } : e));
  const projected: GameState = {
    ...state,
    battle: {
      ...b,
      entities,
      encounter: { ...encounter, turn: { ...turn, actions: turn.actions - 1, mustMove: false } },
    },
  };
  return actor.skillIds.flatMap((skillId) => {
    const card = b.skills.find((s) => s.id === skillId);
    if (!card || turn.usedSkillIds.includes(skillId)) return [];
    const self = heroSkillUsesSelfTarget(card);
    const targets = readPrintedTargets(card);
    const base = {
      actorId: actor.id,
      skillId,
      ...(command.allTrinkets ? { allTrinkets: true as const } : {}),
    };
    const targetIds = entities
      .filter(
        (e) =>
          !e.dead &&
          (!self || e.id === actor.id) &&
          !checkHeroAction(
            projected,
            targets.kind === "exact" && targets.max > 1
              ? { type: "playHeroSkillTargets", ...base, targetIds: [e.id] }
              : { type: "playHeroSkill", ...base, targetId: e.id },
          ).reason,
      )
      .map((e) => e.id);
    return targetIds.length ? [{ skillId, targetIds }] : [];
  });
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
  const actor = state.battle?.entities.find((e) => e.id === command.actorId);
  const card = state.battle?.skills.find((s) => s.id === command.skillId);
  const printed =
    card &&
    skillCardThresholds(card, actor?.form === "beast" && card.back_face_skill ? "back" : "front");
  return outcomes[0]!.map(({ targetId }) => {
    const rows = outcomes.flatMap((row) => row.filter((r) => r.targetId === targetId));
    const target = state.battle?.entities.find((entity) => entity.id === targetId);
    const poolId = target?.oneBodyPoolId;
    const shared =
      poolId &&
      outcomes[0]!.some(
        (r) =>
          r.targetId !== targetId &&
          state.battle?.entities.find((e) => e.id === r.targetId)?.oneBodyPoolId === poolId,
      );
    const life = poolId ? state.battle?.oneBodyPools?.[poolId]?.life : target?.life;
    // 使用每面试算已结算的伤口，避免把印刷治疗当作实得。多个部位共用生命时不单独推算余额。
    const remaining = (outcome: "hit" | "crit" | null) =>
      life === undefined || shared
        ? []
        : [
            ...new Set(
              rows
                .filter(
                  (r) => r.outcome === outcome && (r.effect === "damage" || r.effect === "heal"),
                )
                .map((r) => Math.max(0, life - r.wounds)),
            ),
          ];
    const effects = new Set(
      rows
        .flatMap((r) => [
          ...(r.targetStatusEffects ?? []),
          ...(targetId === command.actorId ? (r.actorStatusEffects ?? []) : []),
        ])
        .map((s) => s.kind),
    );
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
      printed,
      faces: rows.map((r) => r.outcome),
      effect: rows.find((r) => r.effect)?.effect,
      rolled: rows.some((r) => r.outcome !== null),
      hits: rows.filter((r) => r.outcome === "hit" || r.outcome === "crit").length,
      criticals: rows.filter((r) => r.outcome === "crit").length,
      hit: amounts("hit"),
      critical: amounts("crit"),
      fixed: amounts(null),
      remaining: { hit: remaining("hit"), critical: remaining("crit"), fixed: remaining(null) },
      possibleStatuses: [...effects],
      riposte: Math.max(...rows.map((r) => r.riposteDamage ?? 0)),
    };
  });
}
