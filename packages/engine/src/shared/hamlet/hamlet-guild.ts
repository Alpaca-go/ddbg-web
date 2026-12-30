import { skillBelongsToFormalHero } from "../core/formal-roster-catalog";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import {
  currentHamletHero,
  enterBuildingWithCreepingSickness,
  finishHamletAction,
} from "./hamlet-actions";
import { hamletServiceGoldDeltaFromActiveBossThreat } from "../../core/bosses/threat-hamlet";
import { buildingLevelsProblem } from "./hamlet-buildings";
import { ownedHeroSkills } from "../../core/heroes/hero-loadout";
import { trinketPoolProblem } from "../trinkets/trinket-acquisition";

/** 只读价格与正式升级共用，村庄付费服务叠加当前首领威胁。 */
export function guildPrices(d: NonNullable<GameState["dungeon"]>) {
  const surcharge = hamletServiceGoldDeltaFromActiveBossThreat(d);
  return {
    surcharge,
    hero: { xp: 4, gold: 2 + surcharge },
    skill: { xp: 2, gold: 1 + surcharge },
  };
}

function problem(state: GameState) {
  const d = state.dungeon,
    h = d?.hamlet,
    hero = currentHamletHero(state);
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    h?.phase !== "heroActions" ||
    h.active ||
    !hero ||
    d.heroes.length !== 4 ||
    d.heroes.some(
      (a) => a.dead || !Number.isSafeInteger(a.stress) || a.stress < 0 || a.stress > 9,
    ) ||
    !h.preparationDays ||
    (h.remainingDays ?? h.preparationDays) < 1 ||
    !Number.isSafeInteger(d.gold) ||
    d.gold < 0 ||
    buildingLevelsProblem(d) ||
    (d.trinkets !== undefined && trinketPoolProblem(d.trinkets, d.heroes))
  )
    return "请按村庄当天顺序访问公会";
  const stat = d.battleCatalog?.heroStats.find((s) => s.id === hero.heroStatId);
  const owned = d.battleCatalog ? ownedHeroSkills(hero, d.battleCatalog) : null;
  const equipped = Array.isArray(hero.skillIds)
    ? hero.skillIds.map((id) => owned?.find((s) => s.id === id))
    : [];
  const xp = hero.xp === undefined ? 0 : hero.xp,
    removed = hero.permanentlyRemovedSkillIds === undefined ? [] : hero.permanentlyRemovedSkillIds;
  return !stat?.attributesVerified ||
    ![1, 2, 3].includes(stat.level) ||
    !hero.attributesVerified ||
    ![1, 2, 3].includes(hero.level!) ||
    hero.level !== stat.level ||
    (hero.heroLevel !== undefined && hero.heroLevel !== hero.level) ||
    hero.life !== stat.life ||
    !Number.isSafeInteger(xp) ||
    xp < 0 ||
    !owned ||
    !equipped.length ||
    equipped.length > 2 + hero.level! ||
    equipped.some((s) => !s) ||
    new Set(equipped.map((s) => s!.name)).size !== equipped.length ||
    !Array.isArray(removed) ||
    new Set(removed).size !== removed.length ||
    removed.some(
      (id) =>
        hero.skillIds!.includes(id) ||
        !d.battleCatalog!.skills.some(
          (s) =>
            s.id === id &&
            skillBelongsToFormalHero(stat.name!, s) &&
            s.level < 3 &&
            !s.verification.unverified,
        ),
    )
    ? "公会缺已核实英雄/技能、有效个人XP或永久移除记录"
    : null;
}
function nextSkills(state: GameState) {
  const d = state.dungeon!,
    hero = currentHamletHero(state)!;
  const owned = ownedHeroSkills(hero, d.battleCatalog!)!;
  return owned.flatMap((old) => {
    const next = d.battleCatalog!.skills.filter(
      (s) =>
        skillBelongsToFormalHero(
          d.battleCatalog!.heroStats.find((c) => c.id === hero.heroStatId)!.name!,
          s,
        ) &&
        s.name === old.name &&
        s.level === old.level + 1 &&
        !s.verification.unverified &&
        !hero.permanentlyRemovedSkillIds?.includes(s.id),
    );
    return old.level < 3 && next.length === 1 ? [{ old, next: next[0]! }] : [];
  });
}
function nextHeroStat(state: GameState) {
  const d = state.dungeon!,
    hero = currentHamletHero(state)!,
    stat = d.battleCatalog!.heroStats.find((s) => s.id === hero.heroStatId)!;
  if (hero.level! >= 3) return null;
  const next = d.battleCatalog!.heroStats.filter(
    (s) =>
      s.name === stat.name &&
      s.level === hero.level! + 1 &&
      s.attributesVerified &&
      Number.isSafeInteger(s.life) &&
      s.life > hero.life!,
  );
  return next.length === 1 ? next[0]! : null;
}
function shortfall(state: GameState, kind: "skill" | "hero") {
  const d = state.dungeon!,
    cost = guildPrices(d)[kind];
  const xp = Math.max(0, cost.xp - (currentHamletHero(state)!.xp ?? 0));
  const gold = Math.max(0, cost.gold - d.gold);
  return xp || gold ? { xp, gold } : null;
}
function skillUpgrades(state: GameState) {
  return shortfall(state, "skill") ? [] : nextSkills(state);
}
function heroUpgrade(state: GameState) {
  return shortfall(state, "hero") ? null : nextHeroStat(state);
}

const guildLimit = 2;
/** 访问前只读当前能选的项目，不提前触发进门效果，也不占用公会。 */
export function guildVisitPreview(state: GameState, actorId: string) {
  if (!canVisitGuild(state, actorId)) return;
  const skills = nextSkills(state).length;
  const stat = nextHeroStat(state);
  const skillCost = shortfall(state, "skill");
  const heroCost = shortfall(state, "hero");
  const available = (skillCost ? 0 : skills) + Number(!!stat && !heroCost);
  return {
    available,
    limit: guildLimit,
    missing: available ? null : skills ? skillCost : stat ? heroCost : null,
    exposure: state.dungeon!.hamlet!.buildingWounds?.guild ?? 0,
  };
}

/** 读取已生成的选择，不改动写入历史存档的 prompt。 */
export function guildChoiceSummary(options: readonly { id: string }[], used = 0) {
  const count = options.filter((o) => o.id !== "leave").length;
  return count
    ? `公会 · 当前可选 ${count} 项，本次最多还能升级 ${guildLimit - used} 项`
    : "公会 · 暂无可升级项目，可结束访问";
}

function pending(state: GameState): ApplyResult {
  const d = state.dungeon!,
    hero = currentHamletHero(state)!,
    remaining = guildLimit - d.hamlet!.guildUpgrades!,
    nextHero = heroUpgrade(state),
    prices = guildPrices(d),
    heroCost = prices.hero.gold,
    skillCost = prices.skill.gold;
  const choice = {
    id: `hamlet-guild:${d.decision}`,
    actorId: hero.id,
    prompt: `公会：还可升级${remaining}项（英雄4 XP+${heroCost}金 / 技能2 XP+${skillCost}金，含未装备拥有技能）`,
    options: [
      ...(nextHero
        ? [
            {
              id: "upgrade-hero",
              label: `永久升级英雄 ${["I", "II", "III"][hero.level! - 1]}→${nextHero.level === 2 ? "II" : "III"}（4 XP，${heroCost}金）`,
            },
          ]
        : []),
      ...skillUpgrades(state).map(({ old, next }) => ({
        id: `upgrade:${old.id}`,
        label: `永久升级 ${old.name} ${["I", "II", "III"][old.level - 1]}→${next.level === 2 ? "II" : "III"}${hero.skillIds!.includes(old.id) ? "" : "（未装备）"}（2 XP，${skillCost}金）`,
      })),
      { id: "leave", label: "结束公会访问" },
    ],
  };
  return {
    state: { ...state, dungeon: { ...d, decision: d.decision + 1, pending: choice } },
    pendingChoice: choice,
    events: [
      {
        type: "dungeonUpdated",
        message: guildChoiceSummary(choice.options, d.hamlet?.guildUpgrades),
      },
    ],
  };
}
/** 只读可用性查询：避免 UI 在渲染期试跑 `visitGuild`。 */
export function canVisitGuild(state: GameState, actorId: string): boolean {
  const d = state.dungeon;
  const h = d?.hamlet;
  return Boolean(
    !problem(state) &&
    d &&
    h &&
    !d.pending &&
    h.guildUpgrades === undefined &&
    currentHamletHero(state)?.id === actorId &&
    !h.blockedBuildings.includes("guild") &&
    !h.visitedBuildings?.includes("guild"),
  );
}

export function visitGuild(state: GameState, actorId: string): ApplyResult {
  const reason = problem(state),
    d = state.dungeon,
    h = d?.hamlet;
  if (
    reason ||
    !d ||
    !h ||
    d.pending ||
    h.guildUpgrades !== undefined ||
    currentHamletHero(state)!.id !== actorId ||
    h.blockedBuildings.includes("guild") ||
    h.visitedBuildings?.includes("guild")
  )
    return rejectBattleCommand(state, reason ?? "公会已封锁/占用、有待选或不是当前英雄");
  const entry = enterBuildingWithCreepingSickness(state, actorId, "guild");
  if (entry.status === "stopped") return entry.result;
  const entered = entry.result.state;
  const result = pending({
    ...entered,
    dungeon: {
      ...entered.dungeon!,
      hamlet: {
        ...entered.dungeon!.hamlet!,
        guildUpgrades: 0,
        visitedBuildings: [...(h.visitedBuildings ?? []), "guild"],
      },
    },
  });
  return { ...result, events: [...entry.result.events, ...result.events] };
}
function finish(state: GameState): ApplyResult {
  const d = state.dungeon!,
    actor = currentHamletHero(state)!;
  const h = { ...d.hamlet! };
  delete h.guildUpgrades;
  return {
    state: {
      ...state,
      dungeon: finishHamletAction({ ...d, hamlet: h, pending: null }, actor.id, false),
    },
    events: [{ type: "dungeonUpdated", message: `${actor.id}结束公会访问；每次最多两项升级` }],
  };
}
function applySkillUpgrade(state: GameState, optionId: string): ApplyResult {
  const d = state.dungeon!,
    hero = currentHamletHero(state)!;
  const selected = skillUpgrades(state).find(({ old }) => `upgrade:${old.id}` === optionId);
  if (!selected)
    return rejectBattleCommand(state, "技能已达III、未拥有、未核实或XP/金币不足，未付款");
  const plans = hero.nextQuestSkillUpgrades;
  if (
    plans !== undefined &&
    (!Array.isArray(plans) ||
      plans.some((u) => !u) ||
      new Set(plans.map((u) => u.originalSkillId)).size !== plans.length ||
      plans.some(
        (u) =>
          !hero.skillIds!.includes(u.originalSkillId) ||
          !d.battleCatalog!.skills.some(
            (s) =>
              s.id === u.temporarySkillId &&
              !s.verification.unverified &&
              [2, 3].includes(s.level) &&
              skillBelongsToFormalHero(
                d.battleCatalog!.heroStats.find((c) => c.id === hero.heroStatId)!.name!,
                s,
              ) &&
              s.name === d.battleCatalog!.skills.find((c) => c.id === u.originalSkillId)?.name,
          ),
      ))
  )
    return rejectBattleCommand(state, "铁匠临时卡记录无效，未付款或移除原卡");
  const equipped = hero.skillIds!.includes(selected.old.id);
  const skillIds = equipped
    ? hero.skillIds!.map((id) => (id === selected.old.id ? selected.next.id : id))
    : hero.skillIds!;
  const updated = {
    ...hero,
    xp: (hero.xp ?? 0) - guildPrices(d).skill.xp,
    skillIds,
    permanentlyRemovedSkillIds: [...(hero.permanentlyRemovedSkillIds ?? []), selected.old.id],
    ...(hero.combat ? { combat: { ...hero.combat, skillIds } } : {}),
    ...(plans
      ? {
          nextQuestSkillUpgrades: plans.map((u) =>
            u.originalSkillId !== selected.old.id
              ? u
              : {
                  originalSkillId: selected.next.id,
                  temporarySkillId:
                    d.battleCatalog!.skills.find((c) => c.id === u.temporarySkillId)!.level <
                    selected.next.level
                      ? selected.next.id
                      : u.temporarySkillId,
                },
          ),
        }
      : {}),
  };
  const count = d.hamlet!.guildUpgrades! + 1;
  const cost = guildPrices(d).skill.gold;
  const next = {
    ...state,
    dungeon: {
      ...d,
      gold: d.gold - cost,
      pending: null,
      heroes: d.heroes.map((a) => (a.id === hero.id ? updated : a)),
      hamlet: { ...d.hamlet!, guildUpgrades: count },
    },
  };
  const result = count === guildLimit ? finish(next) : pending(next);
  return {
    ...result,
    events: [
      {
        type: "dungeonUpdated",
        message: `${hero.id}支付2 XP和${cost}金：${selected.old.name}永久升至${selected.next.level}级${equipped ? "" : "（未装备）"}，旧卡永久移出；铁匠归还卡同步更新`,
      },
      ...result.events,
    ],
  };
}
function applyHeroUpgrade(state: GameState): ApplyResult {
  const d = state.dungeon!,
    hero = currentHamletHero(state)!,
    nextStat = heroUpgrade(state);
  if (!nextStat)
    return rejectBattleCommand(state, "英雄已达III、缺已核实下级卡或XP/金币不足，未付款");
  const diseaseId = hero.diseaseId;
  const updated = {
    ...hero,
    xp: (hero.xp ?? 0) - guildPrices(d).hero.xp,
    heroStatId: nextStat.id,
    level: nextStat.level,
    life: nextStat.life,
    attributesVerified: true as const,
    ...(hero.heroLevel !== undefined ? { heroLevel: nextStat.level } : {}),
    ...(diseaseId !== undefined ? { diseaseId } : {}),
    ...(hero.combat
      ? {
          combat: {
            ...hero.combat,
            heroStatId: nextStat.id,
            heroLevel: nextStat.level,
            life: nextStat.life,
            dodge: nextStat.dodge,
            skillIds: hero.skillIds!,
            diseaseId: hero.combat.diseaseId ?? diseaseId ?? null,
          },
        }
      : {}),
  };
  const heroes = d.heroes.map((a) => (a.id === hero.id ? updated : a));
  if (d.trinkets && trinketPoolProblem(d.trinkets, heroes))
    return rejectBattleCommand(state, "饰品容量与新英雄等级不一致，未付款");
  const count = d.hamlet!.guildUpgrades! + 1;
  const cost = guildPrices(d).hero.gold;
  const next = {
    ...state,
    dungeon: {
      ...d,
      gold: d.gold - cost,
      pending: null,
      heroes,
      hamlet: { ...d.hamlet!, guildUpgrades: count },
    },
  };
  const result = count === guildLimit ? finish(next) : pending(next);
  return {
    ...result,
    events: [
      {
        type: "dungeonUpdated",
        message: `${hero.id}支付4 XP和${cost}金：英雄永久升至${nextStat.level}级，技能槽${2 + nextStat.level}、饰品槽${nextStat.level}；已有疾病/状态不因新免疫清除`,
      },
      ...result.events,
    ],
  };
}
export function chooseGuild(state: GameState, choiceId: string, optionId: string): ApplyResult {
  const reason = problem(state),
    d = state.dungeon,
    p = d?.pending,
    hero = currentHamletHero(state);
  if (
    reason ||
    !d ||
    !hero ||
    !p ||
    p.id !== choiceId ||
    !p.id.startsWith("hamlet-guild:") ||
    p.actorId !== hero.id ||
    !p.options.some((o) => o.id === optionId) ||
    ![0, 1].includes(d.hamlet!.guildUpgrades!) ||
    !d.hamlet!.visitedBuildings?.includes("guild")
  )
    return rejectBattleCommand(state, reason ?? "请完成当前公会的有效升级选择");
  if (optionId === "leave") return finish(state);
  if (optionId === "upgrade-hero") return applyHeroUpgrade(state);
  return applySkillUpgrade(state, optionId);
}
