import { finishHamletAction } from "./hamlet-day";
import { readHeroBuffDefence } from "./hamlet-hero-buff";
export { finishHamletAction, settleWarrensHamletDay } from "./hamlet-day";
import { healingTrinketReaction } from "../trinkets/trinket-reactions";
import type { ApplyResult, GameEvent, GameState, PendingChoice } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import { conditionPoolProblem, gainPositiveQuirk, replaceConditionQuirk } from "../core/conditions";
import { resolveHeroHealth } from "../../core/heroes/hero-health";
import { passiveHeal, passiveStress } from "../core/passive";
import { applyPassiveStatus } from "../core/passive-runtime";
import { statusProjection } from "../core/status";
import { useScoutAhead } from "./hamlet-scout-ahead";
import { useExperimentalVapours, vapoursEstimate } from "./hamlet-experimental-vapours";
import { useDarkRitual, darkRitualHealing } from "./hamlet-dark-ritual";
import { usePilfer } from "./hamlet-pilfer";
import {
  useAbominationHamletSkill,
  useEveryRoseHasItsThorn,
  useFieldDressing,
} from "./hamlet-core-skills";
import {
  useLashesSolace,
  useQuarantine,
  useReleaseTheHound,
  useSnakeSkinAndEyes,
  useTrinketScrounge,
  useWoundCare,
  type WoundCareMode,
} from "./hamlet-expansion-skills";
import {
  effectiveHamletSanitariumHealAmount,
  effectiveHamletStressRecoveryAmount,
  hamletServiceGoldDeltaFromActiveBossThreat,
  applyBossThreatCreepingSicknessEndOfHamletDay,
  transferCreepingSicknessBuildingWoundsToHero,
} from "../../core/bosses/threat-hamlet";
import { grantGraveyardVirtue } from "./hamlet-graveyard";
import {
  hauntedHamletCommandProblem,
  isHauntedGraveyardGuard,
} from "../../core/bosses/necromancer/necromancer-ii-graveyard";
import {
  buildingLevelsProblem,
  recoveryServices,
  survivalistServices,
  graveyardServices,
} from "./hamlet-buildings";
import type { RecoveryServiceId, SurvivalistServiceId } from "./hamlet-buildings";

export type HamletActionCommand =
  | {
      readonly type: "passHamletDay";
      readonly actorId: string;
    }
  | {
      readonly type: "useHamletSkill";
      readonly actorId: string;
      readonly skill:
        "experimentalVapours" | "darkRitual" | "everyRoseHasItsThorn" | "fieldDressing";
      readonly targetId: string;
    }
  | {
      readonly type: "visitHamletBuilding";
      readonly actorId: string;
      readonly serviceId:
        RecoveryServiceId | SurvivalistServiceId | "graveyardVirtue" | "graveyardGuard";
      readonly quirkIds: readonly string[];
    }
  | {
      readonly type: "useHamletSkill";
      readonly actorId: string;
      readonly skill: "woundCare";
      readonly woundCareMode: WoundCareMode;
      readonly quirkId?: string | undefined;
    }
  | {
      readonly type: "useHamletSkill";
      readonly actorId: string;
      readonly skill:
        | "cleanGuns"
        | "intimidate"
        | "sharpenSpear"
        | "zealousSpeech"
        | "pray"
        | "chant"
        | "scoutAhead"
        | "pilfer"
        | "psycheUp"
        | "angerManagement"
        | "quarantine"
        | "snakeSkinAndEyes"
        | "lashesSolace"
        | "trinketScrounge"
        | "releaseTheHound";
    };
type Hero = DungeonState["heroes"][number];

/** §10.1：一次恢复压力事件触发一次Resilient；村庄不套低光照承压。 */
type Service =
  | ReturnType<typeof recoveryServices>[number]
  | ReturnType<typeof survivalistServices>[number]
  | (typeof graveyardServices)[number];

function servicePrice(service: Service, quirks: number, repay: number) {
  const base =
    service.effect === "quirks" && quirks === 2 ? (service.level === 3 ? 4 : 5) : service.cost;
  return { base, total: base > 0 ? base + repay : 0 };
}

/** 只显示已知效果。进门转移伤口时不推算生死，正面怪癖和美德不提前抽取。 */
export function hamletServicePreview(state: GameState, command: HamletActionCommand) {
  const d = state.dungeon;
  if (!d || command.type !== "visitHamletBuilding") return;
  const hero = d.heroes.find((h) => h.id === command.actorId);
  const service = [...recoveryServices(d), ...survivalistServices(d), ...graveyardServices].find(
    (s) => s.id === command.serviceId,
  );
  if (!hero || !service) return;
  const { base, total } = servicePrice(
    service,
    command.quirkIds.length,
    hamletServiceGoldDeltaFromActiveBossThreat(d),
  );
  const exposure = d.hamlet?.buildingWounds?.[service.building] ?? 0;
  const stress =
    service.effect === "stress" && !exposure
      ? recoverStress(
          hero,
          effectiveHamletStressRecoveryAmount(d, service.building, service.amount),
        )
      : undefined;
  const cure =
    service.effect === "heal" && !exposure
      ? passiveHeal(
          hero,
          service.building === "sanitarium"
            ? effectiveHamletSanitariumHealAmount(d, service.amount)
            : service.amount,
        )
      : undefined;
  const life =
    cure !== undefined && hero.life !== undefined && hero.wounds !== undefined
      ? hero.life - Math.max(0, hero.wounds - cure)
      : undefined;
  return { hero, service, base, total, exposure, stress, life };
}

function recoverStress(hero: Hero, amount: number) {
  return Math.max(0, hero.stress + passiveStress(hero, -amount, 5).amount);
}
export function currentHamletHero(state: GameState) {
  const d = state.dungeon,
    h = d?.hamlet;
  return h?.phase === "heroActions"
    ? d!.heroes.find((hero) => hero.id === h.heroOrder.find((id) => !h.actedHeroes?.includes(id)))
    : undefined;
}
function syncHero(hero: Hero): Hero {
  return hero.combat
    ? {
        ...hero,
        combat: {
          ...hero.combat,
          stress: hero.stress,
          wounds: hero.wounds!,
          diseaseId: hero.diseaseId ?? null,
          quirkIds: hero.quirkIds ?? [],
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
/** 建筑服务前承受伤口；死亡结束本次访问并交给已有替补流程。 */
export function enterBuildingWithCreepingSickness(
  state: GameState,
  heroId: string,
  building: string,
): { readonly status: "entered" | "stopped"; readonly result: ApplyResult } {
  const d = state.dungeon!;
  if (!d.warrensGameplayRules || !d.hamlet?.buildingWounds?.[building])
    return { status: "entered", result: { state, events: [] } };
  const hero = d.heroes.find((a) => a.id === heroId)!;
  const exposure = transferCreepingSicknessBuildingWoundsToHero(d, hero, building, state.seed);
  if (exposure.status === "refused")
    return { status: "stopped", result: rejectBattleCommand(state, exposure.reason) };
  const synced = syncHero(exposure.hero);
  const updated =
    synced.dead && synced.combat ? { ...synced, combat: { ...synced.combat, dead: true } } : synced;
  const wounded = {
    ...exposure.dungeon,
    heroes: d.heroes.map((a) => (a.id === hero.id ? updated : a)),
  };
  const events: GameEvent[] = exposure.health
    ? [
        {
          type: "heroHealthResolved",
          entityId: hero.id,
          ...exposure.health,
          message: "Creeping Sickness：转移建筑伤口",
        },
      ]
    : [];
  if (!updated.dead)
    return { status: "entered", result: { state: { ...state, dungeon: wounded }, events } };
  const spent = finishHamletAction(
    {
      ...wounded,
      hamlet: {
        ...wounded.hamlet!,
        visitedBuildings: [...(wounded.hamlet!.visitedBuildings ?? []), building],
      },
    },
    hero.id,
    false,
  );
  return {
    status: "stopped",
    result: {
      state: {
        ...state,
        dungeon: {
          ...spent,
          hamletReturn: { ...d.hamletReturn!, phase: "awaitingReplacement" },
          replacementResume: "hamletThreat",
        },
      },
      events: [
        ...events,
        {
          type: "dungeonUpdated",
          message: "Creeping Sickness：英雄在接受服务前死亡，等待替补入队",
        },
      ],
    },
  };
}

/** 一个公开命令完整支付/结算/占用/推进，拒绝不改金币、牌池或RNG。 */
export function applyHamletAction(state: GameState, command: HamletActionCommand): ApplyResult {
  const d = state.dungeon,
    h = d?.hamlet,
    hero = currentHamletHero(state);
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.pending ||
    !h ||
    h.active ||
    !hero ||
    hero.id !== command.actorId ||
    d.heroes.length !== 4 ||
    d.heroes.some(
      (a) => a.dead || !Number.isSafeInteger(a.stress) || a.stress < 0 || a.stress > 9,
    ) ||
    !h.preparationDays ||
    (h.remainingDays ?? h.preparationDays) < 1 ||
    !Number.isSafeInteger(d.gold) ||
    buildingLevelsProblem(d) ||
    d.gold < 0
  )
    return rejectBattleCommand(state, "请按当天姿态顺序完成当前英雄的村庄行动");
  const hauntedProblem = hauntedHamletCommandProblem(state, command);
  if (hauntedProblem) return rejectBattleCommand(state, hauntedProblem);
  let next: DungeonState,
    updated = hero,
    endDay = false,
    message: string;
  let pending: PendingChoice | undefined;
  const healthEvents: GameEvent[] = [];
  if (command.type === "passHamletDay") {
    next = d;
    message = `${hero.id} 空过当天：不访问建筑、不使用村庄技能`;
  } else if (command.type === "visitHamletBuilding" && command.serviceId === "graveyardGuard") {
    if (
      !isHauntedGraveyardGuard(d, hero.id) ||
      !Array.isArray(command.quirkIds) ||
      command.quirkIds.length
    )
      return rejectBattleCommand(state, "只有指定首日守卫可以选择仅完成墓地守卫");
    next = {
      ...d,
      hamlet: {
        ...h,
        visitedBuildings: [...new Set([...(h.visitedBuildings ?? []), "graveyard"])],
      },
    };
    message = `${hero.id} 完成墓地守卫，不使用建筑服务`;
  } else if (command.type === "useHamletSkill") {
    if (command.skill === "experimentalVapours")
      return useExperimentalVapours(state, hero, command.targetId);
    if (command.skill === "darkRitual") return useDarkRitual(state, hero, command.targetId);
    if (command.skill === "everyRoseHasItsThorn")
      return useEveryRoseHasItsThorn(state, hero, command.targetId);
    if (command.skill === "fieldDressing") return useFieldDressing(state, hero, command.targetId);
    if (command.skill === "psycheUp" || command.skill === "angerManagement")
      return useAbominationHamletSkill(state, hero, command.skill);
    if (command.skill === "quarantine") return useQuarantine(state, hero);
    if (command.skill === "snakeSkinAndEyes") return useSnakeSkinAndEyes(state, hero);
    if (command.skill === "woundCare")
      return useWoundCare(state, hero, command.woundCareMode, command.quirkId);
    if (command.skill === "lashesSolace") return useLashesSolace(state, hero);
    if (command.skill === "trinketScrounge") return useTrinketScrounge(state, hero);
    if (command.skill === "releaseTheHound") return useReleaseTheHound(state, hero);
    if (command.skill === "scoutAhead") return useScoutAhead(state, hero);
    if (command.skill === "pilfer") return usePilfer(state, hero);
    const stat = d.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId);
    if (
      !stat?.attributesVerified ||
      ![1, 2, 3].includes(stat.level) ||
      hero.level !== stat.level ||
      stat.name !==
        (
          {
            cleanGuns: "HIGHWAYMAN",
            intimidate: "HELLION",
            sharpenSpear: "HELLION",
            zealousSpeech: "CRUSADER",
            pray: "VESTAL",
            chant: "VESTAL",
          } as const
        )[command.skill]
    )
      return rejectBattleCommand(state, "当前英雄不匹配或缺少已核实属性，不能使用这项村庄技能");
    if (command.skill === "cleanGuns") {
      const applied = applyPassiveStatus(hero, { kind: "buff", duration: 6 }, "self");
      if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
      next = { ...d, heroes: d.heroes.map((a) => (a.id === hero.id ? syncHero(applied.hero) : a)) };
      message = "Clean Guns：自身Buff 6t，完成当天行动";
    } else if (command.skill === "sharpenSpear") {
      // Hero_STAT_FRONT p3：Self Buff 5t，不套目标抗性/免疫。
      const applied = applyPassiveStatus(hero, { kind: "buff", duration: 5 }, "self");
      if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
      next = { ...d, heroes: d.heroes.map((a) => (a.id === hero.id ? syncHero(applied.hero) : a)) };
      message = "Sharpen Spear：自身Buff 5t，完成当天行动";
    } else if (command.skill === "pray" || command.skill === "chant") {
      const heroes: Hero[] = [];
      for (const target of d.heroes) {
        if (command.skill === "pray" && target.id !== hero.id) {
          heroes.push(target);
          continue;
        }
        const targetStat = d.battleCatalog!.heroStats.find((s) => s.id === target.heroStatId);
        const buff = readHeroBuffDefence(targetStat);
        if (
          command.skill === "chant" &&
          (!target.attributesVerified ||
            !targetStat?.attributesVerified ||
            ![1, 2, 3].includes(targetStat.level) ||
            !buff)
        )
          return rejectBattleCommand(state, "Chant目标缺少获批Buff防御");
        const applied = applyPassiveStatus(
          target,
          command.skill === "pray"
            ? { kind: "debuff", duration: 6 }
            : { kind: "buff", duration: 3 },
          command.skill === "pray" ? "self" : "target",
          command.skill === "chant"
            ? {
                resistances: buff!.resistant ? ["buff"] : [],
                immunities: buff!.immune ? ["buff"] : [],
              }
            : undefined,
        );
        if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
        heroes.push(
          syncHero({
            ...applied.hero,
            stress: recoverStress(target, command.skill === "pray" ? 9 : 1),
          }),
        );
      }
      next = { ...d, heroes };
      message =
        command.skill === "pray"
          ? "Pray：自身压力 −9，Debuff 6t；完成当天行动"
          : "Chant：全体压力 −1、Buff 3t；完成当天行动";
    } else if (command.skill === "intimidate") {
      next = {
        ...d,
        hamlet: {
          ...h,
          caretaker: null,
          blockedBuildings: h.blockedBuildings.filter(
            (b) => b !== h.caretaker || h.weekBlockedBuildings?.includes(b),
          ),
        },
      };
      message = "Intimidate：当天看守人移出，保留其他封锁和英雄占用";
    } else if (command.skill === "zealousSpeech" && !h.actedHeroes?.length) {
      next = {
        ...d,
        heroes: d.heroes.map((a) => syncHero({ ...a, stress: recoverStress(a, 5) })),
      };
      endDay = true;
      message = "Zealous Speech：全体压力 −5，当天立即结束，只消耗当天";
    } else return rejectBattleCommand(state, "Zealous Speech只能是当天第一个行动");
  } else {
    const service = [...recoveryServices(d), ...survivalistServices(d), ...graveyardServices].find(
      (s) => s.id === command.serviceId,
    );
    if (
      !service ||
      h.blockedBuildings.includes(service.building) ||
      h.visitedBuildings?.includes(service.building)
    )
      return rejectBattleCommand(state, "该建筑已封锁或当天已接待英雄");
    const ids = command.quirkIds;
    if (
      !Array.isArray(ids) ||
      new Set(ids).size !== ids.length ||
      (command.serviceId !== "removeQuirks" && ids.length)
    )
      return rejectBattleCommand(state, "建筑选项或怪癖选择无效");
    const repay = hamletServiceGoldDeltaFromActiveBossThreat(d);
    const cost = servicePrice(service, ids.length, repay).total;
    if (d.gold < cost) return rejectBattleCommand(state, "共享金币不足，未支付或消耗行动");
    let serviceBase = d;
    if (d.warrensGameplayRules) {
      const exposure = enterBuildingWithCreepingSickness(state, hero.id, service.building);
      if (exposure.status === "stopped") return exposure.result;
      const entered = exposure.result;
      next = serviceBase = entered.state.dungeon!;
      updated = next.heroes.find((a) => a.id === hero.id)!;
      healthEvents.push(...entered.events);
    } else {
      const transferred = transferCreepingSicknessBuildingWoundsToHero(d, hero, service.building);
      if (transferred.status === "refused") return rejectBattleCommand(state, transferred.reason);
      next = transferred.dungeon;
      updated = transferred.hero;
    }
    if (service.effect === "virtue") {
      const gained = grantGraveyardVirtue(serviceBase, hero.id, state.seed);
      if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
      next = gained.dungeon;
      updated = next.heroes.find((a) => a.id === hero.id)!;
    } else if (service.effect === "provisions") {
      const previous =
        updated.nextQuestProvisionDice === undefined ? 0 : updated.nextQuestProvisionDice;
      if (
        !Number.isSafeInteger(previous) ||
        previous < 0 ||
        !Number.isSafeInteger(previous + service.amount)
      )
        return rejectBattleCommand(state, "下次任务奖励补给骰数量无效，未付款或消耗行动");
      updated = { ...updated, nextQuestProvisionDice: previous + service.amount };
    } else if (service.effect === "stress")
      updated = {
        ...updated,
        stress: recoverStress(
          updated,
          effectiveHamletStressRecoveryAmount(next, service.building, service.amount),
        ),
      };
    else if (service.effect === "heal") {
      if (!updated.attributesVerified || updated.life === undefined || updated.wounds === undefined)
        return rejectBattleCommand(state, "治疗缺已核实Life / 伤口");
      const health = resolveHeroHealth(
        { life: updated.life, wounds: updated.wounds, dead: false },
        {
          type: "heal",
          amount: passiveHeal(
            updated,
            healingTrinketReaction(
              next,
              undefined,
              updated.id,
              service.building === "sanitarium"
                ? effectiveHamletSanitariumHealAmount(next, service.amount)
                : service.amount,
            ),
          ),
        },
      );
      if (health.status !== "resolved") return rejectBattleCommand(state, "治疗状态无效");
      updated = { ...updated, wounds: health.state.wounds };
    } else {
      const pool = serviceBase.conditions,
        problem = pool ? conditionPoolProblem(pool, serviceBase.heroes) : "缺疾病 / 怪癖池";
      if (problem || !pool) return rejectBattleCommand(state, problem!);
      if (service.effect === "positiveQuirk") {
        const gained = gainPositiveQuirk(
          pool,
          serviceBase.heroes,
          hero.id,
          state.seed,
          serviceBase.cursor,
        );
        if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
        next = {
          ...serviceBase,
          conditions: gained.pool,
          cursor: gained.cursor,
        };
        updated = gained.heroes.find((a) => a.id === hero.id)!;
        if (gained.replaceOptions) {
          pending = {
            id: `hamlet-abbey-quirk:${d.decision}`,
            actorId: hero.id,
            prompt: "修道院获得第四怪癖：选择替换已有正面怪癖，或弃置新卡",
            options: gained.replaceOptions.map((id) => ({
              id,
              label: `${pool.quirks.find((q) => q.id === id)!.name}${id === gained.quirkId ? "（弃置新卡）" : "（替换已有）"}`,
            })),
          };
        }
      } else if (service.effect === "disease") {
        if (!hero.diseaseId) return rejectBattleCommand(state, "当前英雄没有疾病可移除");
        next = {
          ...serviceBase,
          conditions: { ...pool, diseaseDiscard: [...pool.diseaseDiscard, hero.diseaseId] },
        };
        updated = { ...(d.warrensGameplayRules ? updated : hero), diseaseId: null };
      } else {
        if (ids.length < 1 || ids.length > 2 || ids.some((id) => !hero.quirkIds?.includes(id)))
          return rejectBattleCommand(state, "请选择当前英雄持有的1或2张怪癖");
        next = {
          ...serviceBase,
          conditions: { ...pool, quirkDiscard: [...pool.quirkDiscard, ...ids] },
        };
        updated = {
          ...(d.warrensGameplayRules ? updated : hero),
          quirkIds: hero.quirkIds!.filter((id) => !ids.includes(id)),
        };
      }
    }
    next = {
      ...next,
      gold: d.gold - cost,
      heroes: next.heroes.map((a) => (a.id === hero.id ? syncHero(updated) : a)),
      hamlet: {
        ...(next.hamlet ?? h),
        visitedBuildings: [...((next.hamlet ?? h).visitedBuildings ?? []), service.building],
      },
    };
    message = `${hero.id} · ${service.label.split("（")[0]} · 实付 ${cost} 金`;
  }
  if (pending)
    return {
      state: { ...state, dungeon: { ...next, pending, decision: d.decision + 1 } },
      events: [...healthEvents, { type: "dungeonUpdated", message }],
      pendingChoice: pending,
    };
  next = finishHamletAction(next, hero.id, endDay);
  const hamletAfter = next.hamlet;
  if (command.type === "useHamletSkill") message = hero.id + " · " + message;
  const dayEnded =
    hamletAfter &&
    (hamletAfter.phase === "awaitingCaretaker" || hamletAfter.phase === "preparationComplete");
  if (dayEnded && !d.warrensGameplayRules) {
    const creeping = applyBossThreatCreepingSicknessEndOfHamletDay({ ...state, dungeon: next });
    if (creeping.events.some((event) => event.type === "commandRefused")) {
      const refused = creeping.events.find((event) => event.type === "commandRefused");
      return rejectBattleCommand(state, refused?.message ?? "Creeping Sickness 日末结算失败");
    }
    next = creeping.state.dungeon!;
    const events = [
      ...healthEvents,
      { type: "dungeonUpdated" as const, message },
      ...creeping.events,
    ];
    return { state: { ...state, dungeon: next }, events };
  }
  return {
    state: { ...state, dungeon: next },
    events: [...healthEvents, { type: "dungeonUpdated", message }],
  };
}
/** 已付款并占用；选择仅收尾当前访问，不重抽、不重复收费。 */
export function chooseAbbeyQuirk(
  state: GameState,
  choiceId: string,
  optionId: string,
): ApplyResult {
  const d = state.dungeon,
    pending = d?.pending,
    hero = currentHamletHero(state);
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    !pending ||
    !pending.id.startsWith("hamlet-abbey-quirk:") ||
    pending.id !== choiceId ||
    !pending.options.some((o) => o.id === optionId) ||
    !hero ||
    hero.id !== pending.actorId ||
    d.conditions?.incomingQuirk?.heroId !== hero.id ||
    !d.hamlet?.visitedBuildings?.includes("abbey")
  )
    return rejectBattleCommand(state, "请完成当前修道院正面怪癖选择");
  const applied = replaceConditionQuirk(d.conditions, d.heroes, optionId);
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  const next = finishHamletAction(
    {
      ...d,
      pending: null,
      conditions: applied.pool,
      heroes: applied.heroes.map(syncHero),
    },
    hero.id,
    false,
  );
  return {
    state: { ...state, dungeon: next },
    events: [
      {
        type: "dungeonUpdated",
        message: "修道院正面怪癖选择完成，当前英雄的村庄行动已结束",
      },
    ],
  };
}
/** UI只展示引擎接受的完整行动；修道院选择具体牌组合，包含正负怪癖。 */
/** 只比较有明确对象和固定效果的技能。不会替玩家试抽随机奖励。 */
export function previewHamletSkill(state: GameState, command: HamletActionCommand) {
  if (
    command.type !== "useHamletSkill" ||
    !["pray", "chant", "cleanGuns", "sharpenSpear", "zealousSpeech", "angerManagement"].includes(
      command.skill,
    )
  )
    return [];
  const after = applyHamletAction(state, command).state.dungeon;
  const count = (h: Hero, kind: string) =>
    (h.statusStacks ?? h.combat?.statusStacks ?? []).filter((s) => s.kind === kind).length;
  return (state.dungeon?.heroes ?? []).flatMap((h) => {
    const next = after?.heroes.find((t) => t.id === h.id);
    if (!next || next.dead) return [];
    const buff = count(next, "buff") - count(h, "buff"),
      debuff = count(next, "debuff") - count(h, "debuff");
    return next.stress !== h.stress || buff || debuff
      ? [{ id: h.id, before: h.stress, after: next.stress, buff, debuff }]
      : [];
  });
}
export function serviceMinimum(d: DungeonState, building: string) {
  const services = [...recoveryServices(d), ...survivalistServices(d), ...graveyardServices].filter(
    (s) => s.building === building,
  );
  const extra = hamletServiceGoldDeltaFromActiveBossThreat(d);
  return services.length
    ? Math.min(...services.map((s) => servicePrice(s, 1, extra).total))
    : undefined;
}
export function hamletActionOptions(state: GameState) {
  const hero = currentHamletHero(state);
  if (!hero) return [];
  const options: { label: string; command: HamletActionCommand }[] = [];
  if (isHauntedGraveyardGuard(state.dungeon!, hero.id))
    options.push({
      label: "墓地：仅完成守卫（不使用建筑服务）",
      command: {
        type: "visitHamletBuilding",
        actorId: hero.id,
        serviceId: "graveyardGuard",
        quirkIds: [],
      },
    });
  for (const service of [
    ...recoveryServices(state.dungeon!),
    ...survivalistServices(state.dungeon!),
    ...graveyardServices,
  ]) {
    const serviceId = service.id;
    const groups =
      serviceId === "removeQuirks"
        ? (hero.quirkIds ?? []).flatMap((id, i, all) => [
            [id],
            ...all.slice(i + 1).map((other) => [id, other]),
          ])
        : [[]];
    const repay = hamletServiceGoldDeltaFromActiveBossThreat(state.dungeon!);
    for (const quirkIds of groups) {
      const { base: baseCost, total: totalCost } = servicePrice(service, quirkIds.length, repay);
      options.push({
        label:
          serviceId === "removeQuirks"
            ? `修道院 ${["I", "II", "III"][service.level - 1]}：移除${quirkIds.map((id) => state.dungeon!.conditions?.quirks.find((q) => q.id === id)?.name ?? id).join("、")}（${totalCost} 金）`
            : baseCost > 0 && repay > 0
              ? `${service.label}（含 Repay +${repay} 金）`
              : service.label,
        command: {
          type: "visitHamletBuilding",
          actorId: hero.id,
          serviceId,
          quirkIds,
        },
      });
    }
  }
  options.push(
    {
      label: "Clean Guns：自身 Buff 6t",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "cleanGuns" },
    },
    {
      label: "Scout Ahead：自身压力 +1，下次地牢揭示一个房间",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "scoutAhead" },
    },
    {
      label: "Pilfer：抽取一枚战利品标记（抽取后保持未翻面）",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "pilfer" },
    },
    {
      label: "Sharpen Spear：自身 Buff 5t",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "sharpenSpear" },
    },
    {
      label: "Intimidate：移出当天看守人",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "intimidate" },
    },
    {
      label: "Zealous Speech：全体压力 −5，结束当天",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "zealousSpeech" },
    },
    {
      label: "Pray：自身压力 −9，Debuff 6t",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "pray" },
    },
    {
      label: "Chant：全体压力 −1，Buff 3t",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "chant" },
    },
    {
      label: "Psyche Up（每次村庄限 1 次）：自身 Buff 6t、Protection 6t，全队压力 +1",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "psycheUp" },
    },
    {
      label: "Anger Management：自身压力 −3，全队压力 −1",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "angerManagement" },
    },
    {
      label: "Quarantine：自身承受 6/8/11 点伤口，全体存活英雄压力 −4",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "quarantine" },
    },
    {
      label: "Snake Skin & Eyes：自身 Protection 4t、Buff 4t，其余存活英雄 Buff 2t",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "snakeSkinAndEyes" },
    },
    {
      label: "Wound Care：自身 Debuff 4t，移除疾病",
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "woundCare",
        woundCareMode: "disease",
      },
    },
    {
      label: "Wound Care：自身 Debuff 4t，压力 −5",
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "woundCare",
        woundCareMode: "stress",
      },
    },
    {
      label: "Wound Care：自身 Debuff 4t，治疗 10",
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "woundCare",
        woundCareMode: "heal",
      },
    },
    {
      label: "Lashe's Solace：自身承受 8/11/15 点伤口、压力 −3，并获得 1 张正面怪癖",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "lashesSolace" },
    },
    {
      label: "Trinket Scrounge：支付 5 金并掷 d10 搜刮饰品",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "trinketScrounge" },
    },
    {
      label: "Release the Hound：下次出征抽取地牢板块时多抽 1 张并二选一",
      command: { type: "useHamletSkill", actorId: hero.id, skill: "releaseTheHound" },
    },
  );
  for (const quirkId of hero.quirkIds ?? []) {
    const quirkName =
      state.dungeon!.conditions?.quirks.find((q) => q.id === quirkId)?.name ?? quirkId;
    options.push({
      label: `Wound Care：自身 Debuff 4t，移除怪癖 ${quirkName}`,
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "woundCare",
        woundCareMode: "quirk",
        quirkId,
      },
    });
  }
  for (const target of state.dungeon!.heroes)
    options.push({
      label: `Every Rose Has Its Thorn：${target.id} 每项怪癖/疾病压力 −2`,
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "everyRoseHasItsThorn",
        targetId: target.id,
      },
    });
  for (const target of state.dungeon!.heroes)
    options.push({
      label: `Field Dressing：掷 d10 治疗 ${target.id}（1–3 治 4，4–8 治 2，9–10 压力 +2）`,
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "fieldDressing",
        targetId: target.id,
      },
    });
  for (const target of state.dungeon!.heroes)
    options.push({
      label: `Experimental Vapours：${target.id} · ${vapoursEstimate(state.dungeon!, hero, target)}`,
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "experimentalVapours",
        targetId: target.id,
      },
    });
  for (const target of state.dungeon!.heroes)
    options.push({
      label: `Dark Ritual：自身压力+1；${target.id}治疗${darkRitualHealing(hero.heroStatId ?? "")}、压力−2、Buff 3t`,
      command: {
        type: "useHamletSkill",
        actorId: hero.id,
        skill: "darkRitual",
        targetId: target.id,
      },
    });
  options.push({
    label: "空过当天（不访问建筑、不使用村庄技能）",
    command: { type: "passHamletDay", actorId: hero.id },
  });
  return options.filter(
    (o) => !applyHamletAction(state, o.command).events.some((e) => e.type === "commandRefused"),
  );
}
