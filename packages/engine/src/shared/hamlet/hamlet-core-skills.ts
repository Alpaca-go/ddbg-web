import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";
import { applyPassiveHero, applyPassiveStatus } from "../core/passive-runtime";
import { createRng, rollD10 } from "../core/rng";
import { finishHamletAction } from "./hamlet-day";
import { settleDungeonStress } from "../dungeon/dungeon-stress";
import { statusProjection } from "../core/status";

type Hero = DungeonState["heroes"][number];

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
          ...(hero.statusStacks
            ? {
                statusStacks: hero.statusStacks,
                ...statusProjection(
                  hero.statusStacks,
                  hero.innateProtection ?? hero.combat.innateProtection,
                ),
              }
            : {}),
        },
      }
    : hero;
}

function recoverStress(hero: Hero, amount: number): Hero {
  if (amount <= 0) return hero;
  const stress = Math.max(0, hero.stress + passiveStress(hero, -amount, 5).amount);
  return sync({ ...hero, stress });
}

/**
 * Jester — Every Rose Has Its Thorn：
 * 选定一名存活英雄，其每拥有 1 张怪癖或 1 张疾病，恢复 2 点压力。
 */
export function useEveryRoseHasItsThorn(
  state: GameState,
  actor: Hero,
  targetId: string,
): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  const target = d.heroes.find((h) => h.id === targetId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "JESTER" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level ||
    !target ||
    target.dead
  ) {
    return rejectBattleCommand(state, "Every Rose Has Its Thorn 需要已核实小丑与存活目标英雄");
  }
  const conditionCount = (target.quirkIds?.length ?? 0) + (target.diseaseId ? 1 : 0);
  const recovery = conditionCount * 2;
  const updatedTarget = recoverStress(target, recovery);
  const next = finishHamletAction(
    {
      ...d,
      heroes: d.heroes.map((h) => (h.id === target.id ? updatedTarget : h)),
    },
    actor.id,
    false,
  );
  return {
    state: { ...state, dungeon: next },
    events: [
      {
        type: "dungeonUpdated",
        message: `Every Rose Has Its Thorn：${target.id} 持有 ${conditionCount} 项怪癖/疾病，恢复 ${recovery} 压力`,
      },
    ],
  };
}

/**
 * Arbalest / Musketeer — Field Dressing：
 * 选定一名存活英雄并掷 1 颗 d10：
 * L1: 1–3 治疗 4，4–8 治疗 2，9–10 压力 +2；
 * L2: 1–3 治疗 7，4–8 治疗 4，9–10 压力 +2；
 * L3: 1–3 治疗 9，4–8 治疗 5，9–10 压力 +2。
 */
export function useFieldDressing(state: GameState, actor: Hero, targetId: string): ApplyResult {
  const d = state.dungeon!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  const target = d.heroes.find((h) => h.id === targetId);
  const targetStat = d.battleCatalog?.heroStats.find((s) => s.id === target?.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    (stat.name !== "ARBALEST" && stat.name !== "MUSKETEER") ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level ||
    !target ||
    target.dead ||
    !target.attributesVerified ||
    !targetStat?.attributesVerified ||
    !Number.isSafeInteger(target.life) ||
    target.life !== targetStat.life ||
    !Number.isSafeInteger(target.wounds) ||
    target.wounds! < 0 ||
    target.wounds! > target.life!
  ) {
    return rejectBattleCommand(state, "Field Dressing 需要已核实弩手/火枪手与存活目标英雄及 Life");
  }
  const rng = createRng(state.seed);
  for (let i = 0; i < d.cursor; i++) rng.next();
  const roll = rollD10(rng);
  const nextCursor = d.cursor + 1;

  if (roll <= 8) {
    const healTable = {
      1: [4, 2],
      2: [7, 4],
      3: [9, 5],
    } as const;
    const [highHeal, lowHeal] = healTable[stat.level as 1 | 2 | 3];
    const baseHeal = roll <= 3 ? highHeal : lowHeal;
    const amount = passiveHeal(target, healingTrinketReaction(d, actor.id, target.id, baseHeal));
    const health = resolveHeroHealth(
      { life: target.life!, wounds: target.wounds!, dead: false },
      { type: "heal", amount },
    );
    if (health.status !== "resolved") {
      return rejectBattleCommand(state, "Field Dressing 治疗状态无效");
    }
    const updatedTarget = sync({ ...target, wounds: health.state.wounds });
    const next = finishHamletAction(
      {
        ...d,
        cursor: nextCursor,
        heroes: d.heroes.map((h) => (h.id === target.id ? updatedTarget : h)),
      },
      actor.id,
      false,
    );
    return {
      state: { ...state, dungeon: next },
      events: [
        {
          type: "dungeonUpdated",
          message: `Field Dressing：d10=${roll}，${target.id} 治疗 ${amount}`,
        },
      ],
    };
  }

  const stressed = applyPassiveHero(
    target,
    { type: "stress", amount: 2 },
    state.seed,
    nextCursor,
    5,
  );
  if (stressed.status === "refused") return rejectBattleCommand(state, stressed.reason);
  const finalTarget = sync(stressed.hero);
  const party = d.heroes.map((h) => (h.id === target.id ? finalTarget : h));
  const paid: GameState = {
    ...state,
    dungeon: {
      ...d,
      cursor: stressed.cursor,
      heroes: party,
      phase: "blockedPressure",
      pressureSource: "hamletCoreSkill",
      hamletCoreSkillActorId: actor.id,
    },
  };
  const next =
    finalTarget.stress === 10 && !finalTarget.dead
      ? settleDungeonStress(paid, completeCoreHamletSkillAction)
      : completeCoreHamletSkillAction(paid);
  return {
    ...next,
    events: [
      ...stressed.events,
      {
        type: "dungeonUpdated",
        message: `Field Dressing：d10=${roll}，${target.id} 压力 +2`,
      },
      ...next.events,
    ],
  };
}

/**
 * Abomination — Psyche Up（每次村庄阶段限 1 次）或 Anger Management：
 * - Psyche Up：自身 Buff 6t、Protection 6t，全队存活英雄压力 +1。
 * - Anger Management：自身压力 −3，全队存活英雄压力 −1。
 */
export function useAbominationHamletSkill(
  state: GameState,
  actor: Hero,
  skill: "psycheUp" | "angerManagement",
): ApplyResult {
  const d = state.dungeon!;
  const h = d.hamlet!;
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === actor.heroStatId);
  if (
    !actor.attributesVerified ||
    !stat?.attributesVerified ||
    stat.name !== "ABOMINATION" ||
    ![1, 2, 3].includes(stat.level) ||
    actor.level !== stat.level
  ) {
    return rejectBattleCommand(state, "当前英雄不是已核实堕落者，不能使用该村庄技能");
  }
  if (skill === "angerManagement") {
    const heroes = d.heroes.map((entry) => {
      if (entry.dead) return entry;
      const afterSelf = entry.id === actor.id ? recoverStress(entry, 3) : entry;
      return recoverStress(afterSelf, 1);
    });
    const next = finishHamletAction({ ...d, heroes }, actor.id, false);
    return {
      state: { ...state, dungeon: next },
      events: [
        {
          type: "dungeonUpdated",
          message: "Anger Management：自身压力 −3，全体存活英雄压力 −1",
        },
      ],
    };
  }
  if (h.abominationPsycheUpUsed) {
    return rejectBattleCommand(state, "Psyche Up 每次村庄准备阶段仅可使用一次");
  }
  const buffed = applyPassiveStatus(actor, { kind: "buff", duration: 6 }, "self");
  if (buffed.status === "refused") return rejectBattleCommand(state, buffed.reason);
  const protectedHero = applyPassiveStatus(
    buffed.hero,
    { kind: "protection", duration: 6 },
    "self",
  );
  if (protectedHero.status === "refused") return rejectBattleCommand(state, protectedHero.reason);

  let cursor = d.cursor;
  const passiveEvents: GameEvent[] = [];
  const party: Hero[] = [];
  for (const entry of d.heroes) {
    const baseHero = entry.id === actor.id ? protectedHero.hero : entry;
    if (baseHero.dead) {
      party.push(baseHero);
      continue;
    }
    const stressed = applyPassiveHero(
      baseHero,
      { type: "stress", amount: 1 },
      state.seed,
      cursor,
      5,
    );
    if (stressed.status === "refused") return rejectBattleCommand(state, stressed.reason);
    cursor = stressed.cursor;
    passiveEvents.push(...stressed.events);
    party.push(sync(stressed.hero));
  }
  const paid: GameState = {
    ...state,
    dungeon: {
      ...d,
      cursor,
      heroes: party,
      hamlet: { ...h, abominationPsycheUpUsed: true },
      phase: "blockedPressure",
      pressureSource: "hamletCoreSkill",
      hamletCoreSkillActorId: actor.id,
    },
  };
  const next = party.some((entry) => entry.stress === 10 && !entry.dead)
    ? settleDungeonStress(paid, completeCoreHamletSkillAction)
    : completeCoreHamletSkillAction(paid);
  return {
    ...next,
    events: [
      ...passiveEvents,
      {
        type: "dungeonUpdated",
        message: "Psyche Up：自身 Buff 6t、Protection 6t，全体存活英雄压力 +1",
      },
      ...next.events,
    ],
  };
}

/** 村庄英雄技能已支付效果后的意志检定 / 补人续接。 */
export function completeCoreHamletSkillAction(state: GameState): ApplyResult {
  const d = state.dungeon!;
  const actorId = d.hamletCoreSkillActorId;
  if (!actorId || !d.hamlet || !d.hamletReturn || d.pressureSource !== "hamletCoreSkill") {
    return rejectBattleCommand(state, "村庄英雄技能续接缺少已付费行动人");
  }
  const heroes = d.heroes.map(sync);
  if (heroes.some((h) => h.dead)) {
    return {
      state: {
        ...state,
        dungeon: {
          ...d,
          heroes,
          phase: "inHamlet",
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
          replacementResume: "hamletCoreSkill",
        },
      },
      events: [
        {
          type: "dungeonUpdated",
          message: "村庄英雄技能压力导致死亡，等待补人后结束原行动",
        },
      ],
    };
  }
  const { hamletCoreSkillActorId: _actor, pressureSource: _source, ...rest } = d;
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
    events: [{ type: "dungeonUpdated", message: "村庄英雄技能完成当天一个行动" }],
  };
}
