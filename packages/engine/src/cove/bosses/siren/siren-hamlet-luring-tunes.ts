import type { ApplyResult, GameState } from "../../../shared/core/command";
import { rejectBattleCommand } from "../../../shared/battle/battle";
import { runBossHook } from "../../../core/bosses/hooks";
import { readActiveBossThreatScript } from "../../../core/bosses/threat-passive-runtime";
import { nextBattleRoll } from "../../../shared/battle/battle-roll";
import { caretakerBuilding } from "../../../shared/hamlet/hamlet-event";

const HAMLET_BUILDINGS = [
  "survivalist",
  "tavern",
  "sanitarium",
  "abbey",
  "graveyard",
  "guild",
  "blacksmith",
  "nomadWagon",
] as const;

/** 准备日首日（或前 N 日）开始时抽签访问建筑；封锁建筑跳过，村庄技能仍可用。 */
export function applySirenLuringTunesOnHeroActions(state: GameState): ApplyResult {
  const d = state.dungeon;
  const h = d?.hamlet;
  if (!d || !h || h.phase !== "heroActions" || h.luringTunesAppliedDay === h.day) {
    return { state, events: [] };
  }
  const script = readActiveBossThreatScript(d);
  if (!script) return { state, events: [] };
  const passive = runBossHook(script, "threatPassiveHamlet", {
    scriptId: script.id,
    side: "hamlet",
  });
  if (passive.status !== "ok" || passive.effect !== "luringTunesPrepDayVisit")
    return { state, events: [] };
  const total = h.prepDaysTotal ?? h.preparationDays ?? 0;
  const remaining = h.remainingDays ?? total;
  const prepIndex = total - remaining + 1;
  if (prepIndex < 1 || prepIndex > passive.prepDaysAffected) return { state, events: [] };

  const heroes = [...d.heroes].filter((hero) => !hero.dead);
  if (!heroes.length) return { state, events: [] };
  if (!Number.isSafeInteger(d.cursor))
    return rejectBattleCommand(state, "Luring Tunes 缺有效 RNG 游标（R-048）");

  let cursor = d.cursor;
  const roll = nextBattleRoll(state.seed, cursor++);
  const building = caretakerBuilding(roll);
  if (!building || !HAMLET_BUILDINGS.includes(building as (typeof HAMLET_BUILDINGS)[number])) {
    return rejectBattleCommand(state, "Luring Tunes 建筑落点无效（R-048）");
  }
  const blocked =
    h.blockedBuildings.includes(building) || (h.weekBlockedBuildings ?? []).includes(building);
  let heroPool = heroes;
  if (passive.randomHeroOnly) {
    const heroRoll = nextBattleRoll(state.seed, cursor++);
    heroPool = [heroes[heroRoll % heroes.length]!];
  }
  const visited = [...(h.visitedBuildings ?? [])];
  if (!blocked && !visited.includes(building)) visited.push(building);

  return {
    state: {
      ...state,
      dungeon: {
        ...d,
        cursor,
        hamlet: {
          ...h,
          luringTunesAppliedDay: h.day,
          visitedBuildings: visited,
        },
      },
    },
    events: [
      {
        type: "dungeonUpdated",
        message: blocked
          ? `迫近威胁 · Luring Tunes：d10 ${roll}→${building} 已封锁，跳过自动访问（${script.displayName}）`
          : `迫近威胁 · Luring Tunes：d10 ${roll}→${building}，${passive.randomHeroOnly ? heroPool[0]!.id : "全体英雄"} 登记访问（${script.displayName}）`,
      },
    ],
  };
}
