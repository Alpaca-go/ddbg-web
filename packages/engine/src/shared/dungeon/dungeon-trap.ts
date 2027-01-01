import { explorationTrapBase } from "./hazard-cost";
import { lightHeroDodgeBonus, trapReflexModifiers } from "../core/hero-dodge";
import {
  defenceTrinketReaction,
  damageTrinketReaction,
  statusCharmReaction,
} from "../trinkets/trinket-reactions";
import { applyPassiveStatus } from "../core/passive-runtime";
import { readHeroPassiveDefence } from "../battle/battle-skill-status";
import heroStats from "../../../../data/normalized/corebox/hero_stat.json";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { resolveAttackDamage } from "../core/attack-damage";
import type { completeDungeonHazard as CompleteHazard } from "./dungeon-exploration";
import { triggerDungeonPassive } from "./dungeon-passive";
import type { PassiveInput } from "../core/passive-runtime";
import { criticalStress, hasQuirk, passiveDamageWounds } from "../core/passive";
import { createRng, rollD10 } from "../core/rng";
import { statusProjection, statusStackProblem } from "../core/status";

export function trapForecast(state: GameState, heroId: string) {
  const d = state.dungeon,
    hero = d?.heroes.find((h) => h.id === heroId),
    stat = d?.battleCatalog?.heroStats.find((s) => s.id === hero?.heroStatId);
  if (!hero || !stat?.attributesVerified || !d?.explorationSetup) return;
  const dodge =
    stat.dodge +
    lightHeroDodgeBonus(d.explorationSetup.light) +
    trapReflexModifiers(hero).reduce((sum, mod) => sum + mod.value, 0);
  return { dodge, accuracy: 8, critical: 2, hit: Math.min(10, Math.max(2, 8 - dodge)) };
}
/** 官方 环境攻击只结算掷探索骰的英雄。 */
export function resolveDungeonTrap(
  completeDungeonHazard: typeof CompleteHazard,
  state: GameState,
  rollId: string,
  heroId: string,
): ApplyResult {
  const refuse = (message: string): ApplyResult => ({
    state,
    events: [{ type: "commandRefused", message }],
  });
  const d = state.dungeon!;
  const hero = d.heroes.find((h) => h.id === heroId);
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === hero?.heroStatId);
  // 构建期合并的正式目录包含所有英雄的三个等级，不按出征地点过滤。
  const approved = heroStats.cards.find((s) => s.id === stat?.id);
  const config = d.explorationSetup;
  const stacks = hero?.statusStacks ?? hero?.combat?.statusStacks ?? [];
  if (
    !hero ||
    hero.dead ||
    !stat?.attributesVerified ||
    !approved ||
    (stat.rawId !== undefined && stat.rawId !== approved.rawId) ||
    (stat.face !== undefined && stat.face !== approved.face) ||
    hero.attributesVerified !== true ||
    hero.life !== approved.life ||
    hero.level !== approved.level ||
    stat.life !== approved.life ||
    stat.name !== approved.name ||
    stat.level !== approved.level ||
    stat.dodge !== approved.dodge ||
    !Number.isSafeInteger(hero.wounds) ||
    hero.wounds! < 0 ||
    hero.wounds! > hero.life ||
    !Number.isSafeInteger(hero.stress) ||
    hero.stress < 0 ||
    hero.stress > 10 ||
    !config ||
    !Number.isInteger(config.dungeonLevel) ||
    config.dungeonLevel < 1 ||
    config.dungeonLevel > 3 ||
    !Number.isInteger(config.light) ||
    config.light < 0 ||
    config.light > 5 ||
    !Number.isSafeInteger(state.seed) ||
    !Number.isSafeInteger(d.cursor) ||
    d.cursor < 0 ||
    d.cursor === Number.MAX_SAFE_INTEGER ||
    statusStackProblem(stacks)
  )
    return refuse("陷阱攻击需要获批英雄身份、HL / Life / Dodge、有效生命 / 状态、DL / 光照及 RNG");
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const roll = rollD10(rng);
  const { dodge, accuracy, critical: crit } = trapForecast(state, heroId)!;
  const defence = defenceTrinketReaction(
    d,
    heroId,
    roll,
    accuracy - dodge,
    roll <= crit ? "crit" : roll <= accuracy - dodge ? "hit" : "miss",
  );
  const critical = defence.outcome === "crit";
  const hit = critical || defence.outcome === "hit";
  let changed = { ...d, cursor: d.cursor + 1 };
  const events: GameEvent[] = [];
  const apply = (input: PassiveInput): string | null => {
    const result = triggerDungeonPassive(changed, state.seed, [heroId], input, {
      omitStress: critical && (input === "damageTaken" || input === "criticalDamage"),
    });
    if (result.status === "refused") return result.reason;
    changed = result.dungeon;
    events.push(
      ...result.events.map((event) =>
        event.type === "heroHealthResolved" && typeof input !== "string" && input.woundAmounts
          ? { ...event, message: "陷阱伤害与同批追加伤口、死门已结算" }
          : event,
      ),
    );
    return null;
  };
  const rollProblem = roll === 1 ? apply("rolledOne") : roll === 10 ? apply("rolledTen") : null;
  if (rollProblem) return refuse(rollProblem);
  let damage = 0;
  const cancelled = changed.heroes.find((h) => h.id === heroId)!.dead;
  if (!cancelled && hit) {
    const protection = statusProjection(
      stacks,
      hero.innateProtection ?? hero.combat?.innateProtection,
    ).protection;
    damage = resolveAttackDamage(
      hero,
      explorationTrapBase(config.dungeonLevel)[critical ? "critical" : "hit"],
      critical,
      protection,
      defence.halve,
    ).damageDealt;
    const triggers: PassiveInput[] = [
      ...(damage > 0
        ? [
            {
              type: "stress" as const,
              amount: 0,
              woundAmounts: damageTrinketReaction(changed, heroId, [
                damage,
                ...passiveDamageWounds(hero),
              ]),
            },
            "damageTaken" as const,
            ...(critical ? ["criticalDamage" as const] : []),
          ]
        : []),
      ...(critical ? [{ type: "stress" as const, amount: criticalStress(hero, damage > 0) }] : []),
    ];
    for (const trigger of triggers) {
      const problem = apply(trigger);
      if (problem) return refuse(problem);
    }
  } else if (!cancelled && hasQuirk(hero, "Evasive")) {
    const problem = apply({ type: "stress", amount: -1 });
    if (problem) return refuse(problem);
  }
  const live = changed.heroes.find((h) => h.id === heroId)!;
  if (!live.dead && defence.statuses.length) {
    const effects = statusCharmReaction(changed, heroId, heroId, "self", defence.statuses, false);
    let next = live;
    for (const effect of effects) {
      const applied = applyPassiveStatus(
        next,
        effect,
        "self",
        changed.battleCatalog ? readHeroPassiveDefence(changed.battleCatalog, next) : undefined,
      );
      if (applied.status === "refused") return refuse(applied.reason);
      next = applied.hero;
      changed = { ...changed, heroes: changed.heroes.map((h) => (h.id === heroId ? next : h)) };
      if (applied.wounds.length) {
        const problem = apply({ type: "stress", amount: 0, woundAmounts: applied.wounds });
        if (problem) return refuse(problem);
        next = changed.heroes.find((h) => h.id === heroId)!;
      }
      if (next.dead) break;
    }
  }
  const result = completeDungeonHazard(
    state,
    changed,
    rollId,
    `${heroId} Trap：d10=${roll}，Acc 8 − Dodge ${dodge}，Crit 2；${cancelled ? "英雄死亡，攻击中止" : hit ? `${critical ? "暴击" : "命中"}，${damage} 伤害${critical ? "、暴击基础压力1（计入同批追加压力）" : ""}` : "闪避"}（DL ${config.dungeonLevel}）`,
  );
  const trapCheck: NonNullable<GameEvent["trapCheck"]> = {
    roll,
    outcome: cancelled ? "cancelled" : critical ? "crit" : hit ? "hit" : "miss",
  };
  return {
    ...result,
    events: [...events, ...result.events.map((e, i) => (i === 0 ? { ...e, trapCheck } : e))],
  };
}
