import { TOWN_FAIR } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { rejectBattleCommand } from "../battle/battle";
import { conditionPoolProblem } from "../core/conditions";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";
import { completeHamletEvent, hamletEventCompletionProblem } from "./hamlet-event";

/** 全体减压并按英雄等级治疗，全部校验成功后提交并洗回事件。 */
export function applyTownFair(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.pending ||
    d.hamlet?.active !== TOWN_FAIR.id ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((hero) => hero.id)).size !== 4 ||
    !d.conditions ||
    d.conditions.incomingQuirk ||
    conditionPoolProblem(d.conditions, d.heroes) ||
    hamletEventCompletionProblem(d)
  )
    return rejectBattleCommand(state, "Town Fair须在完整回村和有效英雄/事件牌池下结算（R32）");
  const heroes: DungeonState["heroes"][number][] = [];
  for (const hero of d.heroes) {
    const stat = d.battleCatalog?.heroStats.find((card) => card.id === hero.heroStatId);
    if (
      hero.dead ||
      !hero.attributesVerified ||
      !stat?.attributesVerified ||
      ![1, 2, 3].includes(hero.level!) ||
      stat.level !== hero.level ||
      (hero.heroLevel !== undefined && hero.heroLevel !== hero.level) ||
      hero.life === undefined ||
      hero.wounds === undefined ||
      !Number.isSafeInteger(hero.stress) ||
      hero.stress < 0 ||
      hero.stress > 9
    )
      return rejectBattleCommand(
        state,
        "Town Fair缺少获批英雄等级/Life，或生命/压力状态无效（R-048）",
      );
    const health = resolveHeroHealth(
      { life: hero.life, wounds: hero.wounds, dead: false },
      {
        type: "heal",
        amount: passiveHeal(
          hero,
          healingTrinketReaction(d, undefined, hero.id, TOWN_FAIR.healingPerLevel * hero.level!),
        ),
      },
    );
    if (health.status !== "resolved")
      return rejectBattleCommand(
        state,
        health.status === "refused" ? health.reason : "事件治疗不应请求死门骰（R29）",
      );
    const stress = Math.max(0, hero.stress + passiveStress(hero, TOWN_FAIR.stressDelta, 5).amount);
    heroes.push({
      ...hero,
      wounds: health.state.wounds,
      stress,
      ...(hero.combat ? { combat: { ...hero.combat, wounds: health.state.wounds, stress } } : {}),
    });
  }
  const completed = completeHamletEvent({ ...state, dungeon: { ...d, heroes } });
  return {
    ...completed,
    events: [
      {
        type: "dungeonUpdated",
        message: `Town Fair：全体压力减少 ${Math.abs(TOWN_FAIR.stressDelta)}，治疗 ${TOWN_FAIR.healingPerLevel}×英雄等级，已应用 Resilient、Infirm 和 Fast Healer 修正`,
      },
      ...completed.events,
    ],
  };
}
