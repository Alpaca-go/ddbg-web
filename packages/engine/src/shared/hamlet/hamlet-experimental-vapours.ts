import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import { conditionPoolProblem } from "../core/conditions";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";
import { applyPassiveHero } from "../core/passive-runtime";
import { finishHamletAction } from "./hamlet-day";
import { settleDungeonStress } from "../dungeon/dungeon-stress";

type Hero = DungeonState["heroes"][number];
const reviewed = {
  "hero_stat:core:h07:p013:front": { level: 1, heal: 4 },
  "hero_stat:core:h07:p013:back": { level: 2, heal: 7 },
  "hero_stat:core:h07:p014:front": { level: 3, heal: 9 },
} as const;
export function experimentalVapoursHealing(heroStatId: string) {
  return reviewed[heroStatId as keyof typeof reviewed]?.heal;
}
export function vapoursEstimate(d: DungeonState, actor: Hero, target: Hero) {
  const base = experimentalVapoursHealing(actor.heroStatId ?? "");
  if (!base || !target.life || target.wounds === undefined) return "";
  const hp = Math.max(0, target.life - target.wounds);
  const heal = passiveHeal(target, healingTrinketReaction(d, actor.id, target.id, base));
  // 先用原持牌计算治疗，移除疾病后再处理村庄压力。不会预掷死门骰或意志检定。
  const pressure = passiveStress({ ...target, diseaseId: null }, 3, 5);
  const extra = pressure.wounds.reduce((sum, amount) => sum + amount, 0);
  const recovered = Math.min(target.life, hp + heal);
  const stress = Math.min(10, target.stress + pressure.amount);
  return (
    "生命 " +
    hp +
    " → " +
    recovered +
    (target.wounds === 0 ? "（已满）" : "") +
    " · " +
    (target.diseaseId ? "移除疾病" : "无疾病") +
    " · 压力 " +
    target.stress +
    " → " +
    stress +
    (extra
      ? " · 压力额外造成 " + extra + " 创伤，生命降至 " + Math.max(0, recovered - extra)
      : "") +
    (stress === 10 ? "（触发压力结算）" : "")
  );
}
function sync(hero: Hero): Hero {
  return hero.combat
    ? {
        ...hero,
        combat: {
          ...hero.combat,
          wounds: hero.wounds!,
          stress: hero.stress,
          diseaseId: hero.diseaseId ?? null,
          dead: hero.dead ?? false,
          resolveTested: hero.resolveTested ?? false,
          resolveCardId: hero.resolveCardId ?? null,
        },
      }
    : hero;
}

/** 当前版Hero STAT FRONT p13/p14、BACK p13：治疗→除病→压力+3。 */
export function useExperimentalVapours(
  state: GameState,
  actor: Hero,
  targetId: string,
): ApplyResult {
  const d = state.dungeon!,
    pool = d.conditions;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  const row = reviewed[actor.heroStatId as keyof typeof reviewed];
  const target = d.heroes.find((h) => h.id === targetId);
  const targetStat = d.battleCatalog?.heroStats.find((s) => s.id === target?.heroStatId);
  if (
    !row ||
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "PLAGUE DOCTOR" ||
    stat.level !== row.level ||
    actor.level !== row.level ||
    !target ||
    target.dead ||
    !target.attributesVerified ||
    !targetStat?.attributesVerified ||
    !Number.isSafeInteger(target.life) ||
    target.life !== targetStat.life ||
    !Number.isSafeInteger(target.wounds) ||
    target.wounds! < 0 ||
    target.wounds! > target.life! ||
    !pool ||
    conditionPoolProblem(pool, d.heroes)
  )
    return rejectBattleCommand(
      state,
      "Experimental Vapours需要获核瘟疫医生与存活目标、Life和完整疾病/怪癖池",
    );
  const health = resolveHeroHealth(
    { life: target.life!, wounds: target.wounds!, dead: false },
    {
      type: "heal",
      amount: passiveHeal(target, healingTrinketReaction(d, actor.id, target.id, row.heal)),
    },
  );
  if (health.status !== "resolved")
    return rejectBattleCommand(state, "Experimental Vapours治疗状态无效");
  // 原有疾病仍影响治疗；移除疾病后，压力步骤读取治愈后的持牌状态。
  const cured = { ...target, wounds: health.state.wounds, diseaseId: null };
  const applied = applyPassiveHero(cured, { type: "stress", amount: 3 }, state.seed, d.cursor, 5);
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  const paid: GameState = {
    ...state,
    dungeon: {
      ...d,
      cursor: applied.cursor,
      conditions: {
        ...pool,
        diseaseDiscard: [...pool.diseaseDiscard, ...(target.diseaseId ? [target.diseaseId] : [])],
      },
      heroes: d.heroes.map((h) => (h.id === target.id ? sync(applied.hero) : h)),
      phase: "blockedPressure",
      pressureSource: "hamletVapours",
      hamletVapoursActorId: actor.id,
    },
  };
  const next =
    applied.hero.stress === 10 && !applied.hero.dead
      ? settleDungeonStress(paid, completeExperimentalVapoursAction)
      : completeExperimentalVapoursAction(paid);
  return {
    ...next,
    events: [
      ...applied.events,
      {
        type: "dungeonUpdated",
        message: `Experimental Vapours：${target.id} · ${vapoursEstimate(d, actor, target)}`,
      },
      ...next.events,
    ],
  };
}

/** 所有效果已付，只同步意志结果/等待补人并结束原行动；不重复治疗/除病/压力。 */
export function completeExperimentalVapoursAction(state: GameState): ApplyResult {
  const d = state.dungeon!,
    actorId = d.hamletVapoursActorId;
  if (!actorId || !d.hamlet || !d.hamletReturn || d.pressureSource !== "hamletVapours")
    return rejectBattleCommand(state, "Experimental Vapours续接缺少已付费行动人");
  const heroes = d.heroes.map(sync);
  if (heroes.some((h) => h.dead))
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          heroes,
          phase: "inHamlet",
          // 死亡队友尚未行动时取消其余项；替补不获得额外村庄行动。
          hamlet: {
            ...d.hamlet,
            actedHeroes: [
              ...new Set([
                ...(d.hamlet.actedHeroes ?? []),
                ...heroes.filter((h) => h.dead && h.id !== actorId).map((h) => h.id),
              ]),
            ],
          },
          hamletReturn: { ...d.hamletReturn, phase: "awaitingReplacement" },
          replacementResume: "hamletVapours",
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: "Experimental Vapours压力导致死亡，等待补人后结束原行动",
        },
      ],
    };
  const { hamletVapoursActorId: _actor, pressureSource: _source, ...rest } = d;
  void _actor;
  void _source;
  return {
    state: {
      ...state,
      dungeon: finishHamletAction(
        {
          ...rest,
          heroes,
          phase: "inHamlet",
          hamletReturn: { ...d.hamletReturn, phase: "complete" },
        },
        actorId,
        false,
      ),
    },
    events: [{ type: "dungeonUpdated", message: "Experimental Vapours完成当天一个行动" }],
  };
}
